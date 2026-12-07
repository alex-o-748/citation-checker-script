// Sends one plain-text email over SMTP, with no dependency: what
// service/run-periodic.js uses to mail each run's summary.
//
// Toolforge's relay, mail.tools.wmcloud.org on port 25, takes mail from jobs
// without a login (probed from a job on 2026-12-07: EHLO offers STARTTLS but
// no AUTH). Wikitech (Help:Toolforge/Email, "Mail from Tools") asks for a
// From address the tool controls, i.e. <tool>.<anything>@toolforge.org, and
// says the relay rate-limits per address: this is for a few mails a week,
// not bulk mail.
//
// Toolforge's own job emails (jobs.yaml `emails:`) go to the tool's
// maintainers and leave no trace a job can check; this is the path that
// can be pointed at an address of our choosing.

import net from 'node:net';
import { randomUUID } from 'node:crypto';

export const DEFAULT_SMTP_HOST = 'mail.tools.wmcloud.org';
export const DEFAULT_SMTP_PORT = 25;

// RFC 2047 encoded-word for a header value that isn't plain ASCII (article
// titles in a subject can be Cyrillic).
export function encodeHeader(value) {
    return /^[\x20-\x7e]*$/.test(value) ? value : `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=`;
}

const isAddress = value => typeof value === 'string' && /^[^\s<>@,;"]+@[^\s<>@,;"]+\.[^\s<>@,;"]+$/.test(value);

/**
 * The message as sent after DATA: headers, a blank line, the body with CRLF
 * line ends and SMTP dot-stuffing (a line starting "." gets another, so it
 * can't end the message early), and the closing ".".
 */
export function buildMessage({ from, to, subject, text, date = new Date(), messageId }) {
    const domain = from.split('@')[1];
    const headers = [
        `From: ${from}`,
        `To: ${to.join(', ')}`,
        `Subject: ${encodeHeader(subject)}`,
        `Date: ${date.toUTCString().replace('GMT', '+0000')}`,
        `Message-ID: <${messageId ?? randomUUID()}@${domain}>`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=utf-8',
        'Content-Transfer-Encoding: 8bit',
    ];
    const body = text.replace(/\r\n/g, '\n').split('\n').map(line => (line.startsWith('.') ? `.${line}` : line));
    return [...headers, '', ...body, '.'].join('\r\n') + '\r\n';
}

/**
 * Sends one message. Resolves with the server's final reply; rejects with the
 * first reply that isn't the one expected (its code and text in the message),
 * or on a connection error or timeout.
 */
export function sendMail({
    from, to, subject, text,
    host = DEFAULT_SMTP_HOST, port = DEFAULT_SMTP_PORT, heloName,
    timeoutMs = 30000, date, messageId,
}) {
    const recipients = Array.isArray(to) ? to : [to];
    if (!isAddress(from)) return Promise.reject(new Error(`not an email address: ${from}`));
    if (!recipients.length || !recipients.every(isAddress)) {
        return Promise.reject(new Error(`not an email address: ${recipients.join(', ') || '(none)'}`));
    }
    const message = buildMessage({ from, to: recipients, subject, text, date, messageId });
    // Each command, with the reply code that lets the conversation go on.
    const script = [
        [null, 220],
        [`EHLO ${heloName ?? from.split('@')[1]}`, 250],
        [`MAIL FROM:<${from}> BODY=8BITMIME`, 250],
        ...recipients.map(r => [`RCPT TO:<${r}>`, 250]),
        ['DATA', 354],
        [message, 250, 'message'],
        ['QUIT', 221],
    ];

    return new Promise((resolve, reject) => {
        const socket = net.connect({ host, port });
        let buffer = '';
        let step = 0;
        let settled = false;
        let accepted = null;
        const finish = (error, value) => {
            if (settled) return;
            settled = true;
            socket.destroy();
            if (error) reject(error); else resolve(value);
        };
        socket.setTimeout(timeoutMs, () => finish(new Error(`SMTP ${host}:${port} timed out after ${timeoutMs} ms`)));
        socket.on('error', error => finish(new Error(`SMTP ${host}:${port}: ${error.code || error.message}`)));
        socket.on('close', () => {
            if (accepted) finish(null, accepted);
            else finish(new Error(`SMTP ${host}:${port} closed the connection before the message was accepted`));
        });
        socket.on('data', chunk => {
            buffer += chunk.toString('utf8');
            // A reply is complete at a line "NNN text" (a hyphen continues it).
            for (;;) {
                const match = buffer.match(/^(?:\d{3}-[^\n]*\n)*(\d{3})(?: [^\n]*)?\r?\n/);
                if (!match) return;
                const reply = match[0].trim();
                buffer = buffer.slice(match[0].length);
                const [, expected, kind] = script[step];
                if (Number(match[1]) !== expected) {
                    const sent = kind === 'message' ? 'the message' : (script[step][0] ?? 'the connection');
                    finish(new Error(`SMTP ${host}:${port} answered ${reply} to ${sent}`));
                    return;
                }
                if (kind === 'message') accepted = reply;
                step++;
                if (step >= script.length) { finish(null, accepted ?? reply); return; }
                const [command, , nextKind] = script[step];
                socket.write(nextKind === 'message' ? command : `${command}\r\n`);
            }
        });
    });
}
