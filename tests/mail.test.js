import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';

import { sendMail, buildMessage, encodeHeader } from '../service/mail.js';

// A stand-in SMTP server on localhost: answers each command with what
// `replies` says (or the normal reply) and records the conversation.
async function fakeServer({ replies = {} } = {}) {
    const log = [];
    const server = net.createServer(socket => {
        let buffer = '';
        let inData = false;
        let data = '';
        socket.write('220 fake ESMTP\r\n');
        socket.on('data', chunk => {
            buffer += chunk.toString('utf8');
            if (inData) {
                data += buffer; buffer = '';
                if (!data.endsWith('\r\n.\r\n')) return;
                inData = false;
                log.push({ data });
                socket.write(replies.data ?? '250 2.0.0 queued as X\r\n');
                return;
            }
            let at;
            while ((at = buffer.indexOf('\r\n')) >= 0) {
                const line = buffer.slice(0, at);
                buffer = buffer.slice(at + 2);
                log.push(line);
                const verb = line.split(/[ :]/)[0].toUpperCase();
                if (verb === 'EHLO') socket.write(replies.EHLO ?? '250-fake hello\r\n250-8BITMIME\r\n250 HELP\r\n');
                else if (verb === 'MAIL') socket.write(replies.MAIL ?? '250 OK\r\n');
                else if (verb === 'RCPT') socket.write(replies.RCPT ?? '250 Accepted\r\n');
                else if (verb === 'DATA') { inData = true; data = buffer; buffer = ''; socket.write('354 go ahead\r\n'); }
                else if (verb === 'QUIT') { socket.write('221 bye\r\n'); socket.end(); }
            }
        });
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    return { port: server.address().port, log, close: () => new Promise(resolve => server.close(resolve)) };
}

const message = { from: 'tool.sweeps@toolforge.org', to: ['me@example.org'], subject: 'ruwiki sweep: finished', text: 'Hello\n.hidden dot\nend' };

test('sends one message and resolves with the reply to it', async () => {
    const server = await fakeServer();
    try {
        const reply = await sendMail({ ...message, host: '127.0.0.1', port: server.port });
        assert.match(reply, /^250 2\.0\.0 queued/);
        assert.equal(server.log[0], 'EHLO toolforge.org');
        assert.equal(server.log[1], 'MAIL FROM:<tool.sweeps@toolforge.org> BODY=8BITMIME');
        assert.equal(server.log[2], 'RCPT TO:<me@example.org>');
        const { data } = server.log.find(entry => entry.data);
        assert.match(data, /\r\nSubject: ruwiki sweep: finished\r\n/);
        assert.match(data, /\r\n\r\nHello\r\n\.\.hidden dot\r\nend\r\n\.\r\n$/, 'a line starting with a dot is doubled');
        assert.equal(server.log.at(-1), 'QUIT');
    } finally { await server.close(); }
});

test('a refused recipient rejects with the server\'s reply', async () => {
    const server = await fakeServer({ replies: { RCPT: '550 5.1.1 no such user\r\n' } });
    try {
        await assert.rejects(sendMail({ ...message, host: '127.0.0.1', port: server.port }),
            /answered 550 5\.1\.1 no such user to RCPT TO:<me@example\.org>/);
    } finally { await server.close(); }
});

test('a message the server refuses after DATA rejects', async () => {
    const server = await fakeServer({ replies: { data: '552 too big\r\n' } });
    try {
        await assert.rejects(sendMail({ ...message, host: '127.0.0.1', port: server.port }), /answered 552 too big to the message/);
    } finally { await server.close(); }
});

test('no server, a bad address: rejected without hanging', async () => {
    const server = await fakeServer();
    const port = server.port;
    await server.close();
    await assert.rejects(sendMail({ ...message, host: '127.0.0.1', port, timeoutMs: 2000 }), /ECONNREFUSED|closed/);
    await assert.rejects(sendMail({ ...message, to: ['not an address'], host: '127.0.0.1', port }), /not an email address/);
});

test('headers: a non-ASCII subject is encoded, the body goes as 8-bit UTF-8', () => {
    assert.equal(encodeHeader('plain'), 'plain');
    assert.equal(encodeHeader('Кало'), `=?UTF-8?B?${Buffer.from('Кало').toString('base64')}?=`);
    const built = buildMessage({ ...message, subject: 'Кало', text: 'Москва', date: new Date('2026-12-07T03:00:00Z'), messageId: 'id1' });
    assert.match(built, /^From: tool\.sweeps@toolforge\.org\r\nTo: me@example\.org\r\n/);
    assert.match(built, /\r\nDate: Mon, 07 Dec 2026 03:00:00 \+0000\r\n/);
    assert.match(built, /\r\nMessage-ID: <id1@toolforge\.org>\r\n/);
    assert.match(built, /\r\nContent-Type: text\/plain; charset=utf-8\r\n/);
    assert.match(built, /\r\n\r\nМосква\r\n\.\r\n$/);
});
