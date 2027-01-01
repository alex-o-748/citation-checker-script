// {{Wikipedia:USync |repo=https://github.com/alex-o-748/citation-checker-script |ref=refs/heads/main|path=main.js}}
//Inspired by User:Polygnotus/Scripts/AI_Source_Verification.js
//Inspired by User:Phlsph7/SourceVerificationAIAssistant.js          

(function() {
    'use strict';

// <core-injected>
// --- core/i18n.js ---
// UI localization: the per-language message tables and the functions that
// pick a language for the sidebar and the LLM comment language. main.js's
// WikipediaSourceVerifier.t() looks strings up in MESSAGES[this.lang]; the
// interface is English by default, and only the on-screen UI, notifications,
// dialogs and report output are localized — the LLM prompts (core/prompts.js)
// stay in English by design, since the few-shot examples are tuned against
// the benchmark.
//
// Strings are keyed by their English source text: `this.t('Verify Claim')`.
// The per-language table supplies the override; a missing key falls back to
// the English key itself, so untranslated strings degrade gracefully. Use
// `{name}`-style placeholders for interpolation: t('Set {name} API Key', {name}).
//
// Adding a language: write its table, register it in MESSAGES, and add its
// name to PROMPT_LANGUAGES so verdict comments come back in that language
// too. detectUiLang() picks it up automatically — no other wiring, except
// that a right-to-left language also goes in RTL_LANGS.
// `tests/i18n.test.js` fails if a table drifts out of parity with French.

const FR_MESSAGES = {
    // Sidebar structure
    'Selected Claim': 'Affirmation sélectionnée',
    'Click on a reference number [1] next to a claim to verify it against its source.':
        'Cliquez sur un numéro de référence [1] à côté d’une affirmation pour la vérifier par rapport à sa source.',
    'Source Content': 'Contenu de la source',
    'No source loaded yet.': 'Aucune source chargée pour le moment.',
    'Verification Result': 'Résultat de la vérification',

    // Buttons and inputs
    'Close': 'Fermer',
    'Set API Key': 'Définir la clé API',
    'Verify Claim': 'Vérifier l’affirmation',
    'Verifying...': 'Vérification…',
    'Change Key': 'Modifier la clé',
    'Remove API Key': 'Supprimer la clé API',
    'Paste the source text here...': 'Collez le texte de la source ici…',
    'Load Text': 'Charger le texte',
    'Cancel': 'Annuler',
    'Paste source text manually': 'Coller le texte de la source manuellement',
    'Replace the fetched source content with text you paste in (e.g., the full article from The Wikipedia Library)':
        'Remplacer le contenu récupéré de la source par un texte que vous collez (par ex. l’article complet de la Bibliothèque Wikipédia)',
    'Verify All Citations': 'Vérifier toutes les citations',
    'Stop': 'Arrêter',
    'Back to Report': 'Retour au rapport',
    'Save': 'Enregistrer',
    'Give feedback': 'Signaler un problème',

    // Feedback controls
    'Was this right?': 'Est-ce correct ?',
    'Yes': 'Oui',
    'No': 'Non',
    'This verdict looks right': 'Ce verdict semble correct',
    'This verdict looks wrong': 'Ce verdict semble erroné',
    'What should it have been?': 'Quel aurait dû être le verdict ?',
    'Thanks — recorded.': 'Merci — c’est enregistré.',
    'Could not record that, sorry.': 'Impossible d’enregistrer, désolé.',
    'Comment': 'Commenter',
    'Edit Section': 'Modifier la section',

    // Provider info
    '✓ Using your {name} API key': '✓ Utilisation de votre clé API {name}',
    '✓ Free to use. Optional: ': '✓ Gratuit. Facultatif : ',
    'add your {name} API key': 'ajoutez votre clé API {name}',
    '✓ Free to use': '✓ Gratuit',
    'API key configured for {name}': 'Clé API configurée pour {name}',
    'API key required for {name}': 'Clé API requise pour {name}',
    'Version {version}': 'Version {version}',
    'Changes and older versions': 'Modifications et anciennes versions',
    'Results are logged for research. Your username is not recorded.':
        'Les résultats sont enregistrés à des fins de recherche. Votre nom d’utilisateur n’est pas enregistré.',
    'Claim scope': 'Portée de l’affirmation',
    'Full claim': 'Affirmation complète',
    'Last sentence only': 'Dernière phrase uniquement',
    '"Last sentence only" avoids flagging a multi-sentence claim as unsupported just because an earlier sentence lacks a citation.':
        '« Dernière phrase uniquement » évite de signaler une affirmation de plusieurs phrases comme non étayée simplement parce qu’une phrase précédente manque de source.',
    'Rank problems by severity': 'Classer les problèmes par gravité',
    // Lead check (core/lead-check.js)
    'Verify All also checks each sentence of the lead against the rest of the article, since a lead statement may be sourced in the body instead. A lead citation found to support only part of its claim is then set aside rather than counted as a problem. A few extra model calls per article.':
        '« Vérifier toutes les citations » compare aussi chaque phrase du résumé introductif au reste de l\'article, car une affirmation du résumé introductif peut être sourcée dans le corps de l\'article. Une citation du résumé introductif qui ne soutient qu\'une partie de son affirmation est alors mise de côté plutôt que comptée comme un problème. Quelques appels supplémentaires au modèle par article.',
    'Check the lead against the body':
        'Comparer le résumé introductif au corps de l\'article',
    'This citation is in the lead, where a statement can be supported by the article body instead of its own citation. This verdict may only mean the source backs part of the sentence. Verify All Citations also checks the lead against the body.':
        'Cette citation se trouve dans le résumé introductif, où une affirmation peut être sourcée par le corps de l\'article plutôt que par sa propre citation. Ce verdict peut seulement signifier que la source ne soutient qu\'une partie de la phrase. « Vérifier toutes les citations » compare aussi le résumé introductif au corps de l\'article.',
    'Set aside: lead':
        'Mise de côté : résumé introductif',
    'In the lead, a statement can be supported by the article body instead of its own citation, so a lead citation that backs only part of its claim, or none of it, is not counted as a problem. The lead check above covers what the body says. These are worth a look when the claim is contentious.':
        'Dans le résumé introductif, une affirmation peut être sourcée par le corps de l\'article plutôt que par sa propre citation : une citation du résumé introductif qui ne soutient qu\'une partie de son affirmation, ou rien de celle-ci, n\'est donc pas comptée comme un problème. La comparaison ci-dessus couvre ce que dit le corps de l\'article. Ces citations méritent un coup d\'œil si l\'affirmation est contestée.',
    '{covered} of {total} lead sentences are covered in the body.':
        '{covered} phrases du résumé introductif sur {total} sont couvertes par le corps de l\'article.',
    'The body is long, so only the sections closest to the lead were sent. A sentence reported as not covered may be in a section that was left out.':
        'Le corps de l\'article est long : seules les sections les plus proches du résumé introductif ont été envoyées. Une phrase signalée comme absente du corps peut se trouver dans une section omise.',
    'Covered in the body ({count})':
        'Couvertes par le corps de l\'article ({count})',
    'Lead vs body':
        'Résumé introductif et corps de l\'article',
    'Contradicts the body':
        'Contredit le corps de l\'article',
    'Not covered in the body':
        'Absent du corps de l\'article',
    'From the body':
        'Dans le corps de l\'article',
    'Section: {section}':
        'Section : {section}',
    'Checking the lead against the body':
        'Comparaison du résumé introductif au corps de l\'article',
    '! Lead sentence !! Finding !! Quote from the body !! Comments':
        '! Phrase du résumé introductif !! Constat !! Citation du corps de l\'article !! Commentaires',
    'Lead sentence: {text}':
        'Phrase du résumé introductif : {text}',
    'This article has no body to check the lead against.':
        'Cet article n\'a pas de corps auquel comparer le résumé introductif.',
    '{count} lead citation set aside':
        '{count} citation du résumé introductif mise de côté',
    '{count} lead citations set aside':
        '{count} citations du résumé introductif mises de côté',
    'Citations':
        'Citations',
    'Details':
        'Détails',
    'Edit section':
        'Modifier la section',
    'Back':
        'Retour',
    'Copy report':
        'Copier le rapport',
    'Wikitext':
        'Wikicode',
    'Plain text':
        'Texte brut',
    '{count} hidden by filter':
        '{count} masquées par le filtre',
    'runs after the citations':
        'après les citations',
    'checking, {done} of {total}':
        'vérification, {done} sur {total}',
    '{covered} of {total} sentences covered':
        '{covered} phrases sur {total} couvertes',
    'not checked (stopped)':
        'non vérifié (arrêt)',
    '{count} lead sentence could not be checked.':
        '{count} phrase du résumé introductif n\'a pas pu être vérifiée.',
    '{count} lead sentences could not be checked.':
        '{count} phrases du résumé introductif n\'ont pas pu être vérifiées.',
    '{count} lead citation was set aside: its source backs only part of its claim, which in the lead the body may cover.':
        '{count} citation du résumé introductif a été mise de côté : sa source ne soutient qu\'une partie de son affirmation, et dans le résumé introductif le reste peut être couvert par le corps de l\'article.',
    '{count} lead citations were set aside: their sources back only part of their claims, which in the lead the body may cover.':
        '{count} citations du résumé introductif ont été mises de côté : leurs sources ne soutiennent qu\'une partie de leurs affirmations, et dans le résumé introductif le reste peut être couvert par le corps de l\'article.',
    // Uncited-text check (core/uncited-check.js)
    'Check uncited text against general knowledge':
        'Vérifier le texte sans référence avec les connaissances générales',
    'With a free provider this check runs on {model}; with a provider that uses an API key of its own, on that provider\'s model.':
        'Avec un fournisseur gratuit, cette vérification utilise {model} ; avec un fournisseur qui utilise sa propre clé API, le modèle de ce fournisseur.',
    'Verify All also checks the sentences that have no citation against the model\'s general knowledge, and lists up to three that look wrong, so a source can be found for them. The model can be wrong about a correct sentence, so this is a prompt to look, not a finding. A few extra model calls per article.':
        '« Vérifier toutes les citations » vérifie aussi les phrases sans référence à l\'aide des connaissances générales du modèle, et signale jusqu\'à trois phrases qui semblent fausses, pour qu\'on leur trouve une source. Le modèle peut se tromper sur une phrase correcte : c\'est une invitation à vérifier, pas un constat. Quelques appels supplémentaires au modèle par article.',
    'Uncited text':
        'Texte sans référence',
    '{count} of {total} sentences may be wrong':
        '{count} phrases sur {total} peut-être fausses',
    'nothing found in {total} sentences':
        'rien trouvé dans {total} phrases',
    'no uncited sentences to check':
        'aucune phrase sans référence à vérifier',
    'could not read the article text':
        'impossible de lire le texte de l’article',
    'nothing found in {checked} of {total} sentences':
        'rien trouvé dans {checked} phrases sur {total}',
    'Checked with {model}, against its general knowledge rather than a source. A finding is a reason to look for a source before changing anything.':
        'Vérifié avec {model}, à partir de ses connaissances générales et non d\'une source. Un signalement est une raison de chercher une source avant de modifier quoi que ce soit.',
    'Only the first {count} of {total} sentences with no citation were checked.':
        'Seules les {count} premières des {total} phrases sans référence ont été vérifiées.',
    'Stopped after {done} of {total} sentences.':
        'Arrêté après {done} phrases sur {total}.',
    '{count} sentence with no citation could not be checked.':
        '{count} phrase sans référence n\'a pas pu être vérifiée.',
    '{count} sentences with no citation could not be checked.':
        '{count} phrases sans référence n\'ont pas pu être vérifiées.',
    'Doubted: “{text}”':
        'Mis en doute : « {text} »',
    'No citation, may be wrong':
        'Sans référence, peut-être faux',
    'Run only this check on this article':
        'Exécuter seulement cette vérification sur cet article',
    'A check is already running.':
        'Une vérification est déjà en cours.',
    'Paragraphs read: {paragraphs}; sentences: {sentences} ({cited} with a citation, {uncited} without).':
        'Paragraphes lus : {paragraphs} ; phrases : {sentences} ({cited} avec une référence, {uncited} sans).',
    'Left out: {short} too short, {leadIns} introducing a list or quotation.':
        'Écartées : {short} trop courtes, {leadIns} introduisant une liste ou une citation.',
    'Model calls: {calls} ({failed} failed); sentences flagged: {flagged}, shown: {shown}.':
        'Appels au modèle : {calls} ({failed} en échec) ; phrases signalées : {flagged}, affichées : {shown}.',
    'Sentences checked ({count})':
        'Phrases vérifiées ({count})',
    'Checking uncited text':
        'Vérification du texte sans référence',
    'Check flagged citations against general knowledge':
        'Vérifier les citations signalées avec les connaissances générales',
    'Verify All also asks the model, without showing it the source, whether it has a reason to believe each flagged claim is wrong. Those it doubts get a small "?", with its reason in the details, and come first among equally serious problems under "Most serious first". The others are left as they are: not being doubted does not make a claim true. A few extra model calls per article.':
        '« Vérifier toutes les citations » demande aussi au modèle, sans lui montrer la source, s’il a une raison de penser que chaque affirmation signalée est fausse. Celles dont il doute reçoivent un petit « ? », avec sa raison dans les détails, et passent en premier parmi les problèmes de même gravité dans l’ordre « Les plus graves d’abord ». Les autres restent telles quelles : une affirmation dont il ne doute pas n’est pas pour autant vraie. Quelques appels au modèle en plus par article.',
    'Checking flagged claims against general knowledge':
        'Vérification des affirmations signalées avec les connaissances générales',
    'Without reading the source, the model believes: {comment}':
        'Sans lire la source, le modèle pense : {comment}',
    'Without reading the source, the model doubts this claim':
        'Sans lire la source, le modèle doute de cette affirmation',
    'Runs one more check on each flagged citation to tell a contradicted key fact from a missing minor detail. Costs one extra model call per flagged citation.':
        'Effectue une vérification supplémentaire sur chaque citation signalée pour distinguer un fait essentiel contredit d’un détail mineur absent. Coûte un appel au modèle de plus par citation signalée.',
    'Checking severity…': 'Évaluation de la gravité…',
    'Checking severity of [{num}]': 'Évaluation de la gravité de [{num}]',
    'Severity': 'Gravité',
    'Key fact contradicted': 'Fait essentiel contredit',
    'Detail contradicted': 'Détail contredit',
    'Key fact not in source': 'Fait essentiel absent de la source',
    'Only a minor detail missing': 'Seul un détail mineur manque',
    'Unclear: source only partly read': 'Incertain : source lue en partie seulement',
    'Unclear: not every cited source was read': 'Incertain : toutes les sources citées n’ont pas été lues',
    'Second check found it supported': 'La seconde vérification la juge étayée',
    'Not ranked': 'Non classé',
    'Contradicted': 'Contredit',
    'Not in source': 'Absent de la source',
    '(minor)': '(mineur)',
    'Order': 'Ordre',
    'Article order': 'Ordre de l’article',
    'Most serious first': 'Les plus graves d’abord',

    // Verifier tab + first-run notification
    'Verify': 'Vérifier',
    'Verify claims against sources': 'Vérifier les affirmations par rapport aux sources',
    'Source Verifier': 'Source Verifier',
    'Source Verifier installed — click the ':
        'Source Verifier installé — cliquez sur l’onglet ',
    ' tab to get started.': ' pour commencer.',

    // Source display
    '✓ PDF content extracted{pageInfo}': '✓ Contenu PDF extrait{pageInfo}',
    ' (page {page} of {total})': ' (page {page} sur {total})',
    ' ({pages} pages)': ' ({pages} pages)',
    '✓ Content fetched successfully': '✓ Contenu récupéré avec succès',
    'Content will be fetched by AI during verification.':
        'Le contenu sera récupéré par l’IA lors de la vérification.',
    '⚠ The source is long and can only be checked partially.':
        '⚠ La source est longue et ne peut être vérifiée que partiellement.',
    'Source URL:': 'URL de la source :',
    'No URL found. Please paste the source text below:':
        'Aucune URL trouvée. Veuillez coller le texte de la source ci-dessous :',
    'Manual Source Text:': 'Texte de source manuel :',
    'No source loaded.': 'Aucune source chargée.',
    'Click "Verify Claim" to verify the selected claim against the source.':
        'Cliquez sur « Vérifier l’affirmation » pour vérifier l’affirmation sélectionnée par rapport à la source.',
    'Part of a group of {count} citations: {numbers}':
        'Fait partie d’un groupe de {count} citations : {numbers}',

    // Verdicts (full, shown for a single verification)
    'SUPPORTED': 'CONFIRMÉE',
    'PARTIALLY SUPPORTED': 'PARTIELLEMENT CONFIRMÉE',
    'NOT SUPPORTED': 'NON CONFIRMÉE',
    'SOURCE UNAVAILABLE': 'SOURCE INDISPONIBLE',
    'ERROR': 'ERREUR',
    // Verdicts (short, shown on report cards/chips)
    'Supported': 'Confirmée',
    'Partial': 'Partielle',
    'Not Supported': 'Non confirmée',
    'Unavailable': 'Indisponible',
    // Reason tag on a 'not supported' verdict
    'Contradiction': 'Contradiction',
    'Omission': 'Omission',

    // Report progress
    'Checking citation [{num}]': 'Vérification de la citation [{num}]',
    'Fetching source for [{num}]': 'Récupération de la source pour [{num}]',
    'Verifying citation [{num}]': 'Analyse de la citation [{num}]',
    'Rate limited, retrying in {secs}s...':
        'Limite de débit atteinte, nouvelle tentative dans {secs} s…',
    'Checking combined sources {token}': 'Vérification des sources combinées {token}',
    'Cancelled after {done} of {total} citations': 'Annulé après {done} sur {total} citations',
    'Cancelled after {done} of {total} citation': 'Annulé après {done} sur {total} citation',
    ' · ~{duration} remaining': ' · ~{duration} restant(e)(s)',
    '{s}s': '{s} s',
    '{m}m {s}s': '{m} min {s} s',

    // Report summary
    'supported': 'confirmées',
    'partial': 'partielles',
    'not supported': 'non confirmées',
    'unavailable': 'indisponibles',
    'errors': 'erreurs',
    'skipped': 'ignorées',
    'Skipped': 'Ignorée',
    'Show {label} citations': 'Afficher les citations {label}',
    'Hide {label} citations': 'Masquer les citations {label}',
    '{count} citations checked': '{count} citations vérifiées',
    '{count} citation checked': '{count} citation vérifiée',
    '{citations} citations across {claims} claims':
        '{citations} citations réparties sur {claims} affirmations',
    '{citations} citations across {claims} claim':
        '{citations} citations réparties sur {claims} affirmation',
    ' · {input} input + {output} output tokens':
        ' · {input} jetons d’entrée + {output} jetons de sortie',
    'Revision: ': 'Révision : ',

    // Report cards / groups
    '⚠ Source is long, only partially checked.':
        '⚠ Source longue, vérifiée partiellement seulement.',
    '⚠ Combined sources are long, only partially checked.':
        '⚠ Sources combinées longues, vérifiées partiellement seulement.',
    'Checking combined sources…': 'Vérification des sources combinées…',
    'All citations are hidden by the current filters. Click a filter above to show them.':
        'Toutes les citations sont masquées par les filtres actuels. Cliquez sur un filtre ci-dessus pour les afficher.',

    // Notifications / dialogs
    'Report copied to clipboard!': 'Rapport copié dans le presse-papiers !',
    'No citations found on this page.': 'Aucune citation trouvée sur cette page.',
    'Are you sure you want to remove the stored API key?':
        'Voulez-vous vraiment supprimer la clé API enregistrée ?',
    'Enter your {name} API Key...': 'Saisissez votre clé API {name}…',
    'Set {name} API Key': 'Définir la clé API {name}',
    'Enter your {name} API Key to enable source verification:':
        'Saisissez votre clé API {name} pour activer la vérification des sources :',
    'Estimated time: ~{minutes} minutes.\n\nContinue?':
        'Durée estimée : ~{minutes} minutes.\n\nContinuer ?',
    'Estimated time: ~{minutes} minute.\n\nContinue?':
        'Durée estimée : ~{minutes} minute.\n\nContinuer ?',

    // Generated result comments
    'No URL found in reference': 'Aucune URL trouvée dans la référence',
    'None of the grouped sources could be retrieved.':
        'Aucune des sources groupées n’a pu être récupérée.',
    'Could not fetch source content': 'Impossible de récupérer le contenu de la source',

    // Exported reports (wikitext + plain text)
    'Citation verification report': 'Rapport de vérification des citations',
    'This is an experimental check of the article sources by [[User:Alaexis/AI_Source_Verification|Source Verifier]]. Treat it with caution, be aware of its [[User:Alaexis/AI_Source_Verification#Limitations|limitations]] and feel free to leave feedback at [[User_talk:Alaexis/AI_Source_Verification|the talk page]].':
        'Ceci est une vérification expérimentale des sources de l’article par [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]]. Les résultats sont à prendre avec précaution : tenez compte de ses [[:en:User:Alaexis/AI_Source_Verification#Limitations|limites]] et n’hésitez pas à laisser un retour sur [[:en:User_talk:Alaexis/AI_Source_Verification|la page de discussion de l’outil]].',
    'Revision checked: ': 'Révision vérifiée : ',
    '! # !! Claim !! Verdict !! Source !! Quote !! Comments':
        '! # !! Affirmation !! Verdict !! Source !! Citation !! Commentaires',
    '{{tick}} Supported': '{{Oui-}} Confirmée',
    '{{bang}} Partially supported': 'Partiellement confirmée',
    '{{cross}} Not supported': '{{Non-}} Non confirmée',
    '{{hmmm}} Source unavailable': 'Source indisponible',
    "''(Combined sources are long, only partially checked.)''":
        "''(Sources combinées longues, vérifiées partiellement seulement.)''",
    "''(Source is long, only partially checked.)''":
        "''(Source longue, vérifiée partiellement seulement.)''",
    '(combined)': '(combinées)',
    // Link text for the source column of the wikitext table: [url source]
    'source': 'source',
    "'''Summary:''' {supported} supported, {partial} partially supported, {notSupported} not supported, {unavailable} source unavailable out of {claims}.":
        "'''Résumé :''' {supported} confirmées, {partial} partiellement confirmées, {notSupported} non confirmées, {unavailable} sources indisponibles sur {claims}.",
    'Not checked: {count} (claim too short, or the check failed).': 'Non vérifiées : {count} (affirmation trop courte, ou échec de la vérification).',
    '{count} citations': '{count} citations',
    '{count} citation': '{count} citation',
    '{claims} claims ({citations} citations)': '{claims} affirmations ({citations} citations)',
    '{claims} claim ({citations} citations)': '{claims} affirmation ({citations} citations)',
    'a PublicAI-hosted open-source LLM': 'un LLM open source hébergé par PublicAI',
    'a HuggingFace-hosted open-source LLM ({model})':
        'un LLM open source hébergé par HuggingFace ({model})',
    'a Wikimedia Lift Wing-hosted open-source LLM ({model})':
        'un LLM open source hébergé par Wikimedia Lift Wing ({model})',
    'Generated by [[User:Alaexis/AI_Source_Verification|Source Verifier]] {version} using {model} on ~~~~~.':
        'Généré par [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]] {version} avec {model} le ~~~~~.',
    ' Tokens used: {input} input, {output} output.':
        ' Jetons utilisés : {input} en entrée, {output} en sortie.',
    'Citation Verification Report: {title}': 'Rapport de vérification des citations : {title}',
    'Provider: {name}': 'Fournisseur : {name}',
    'Revision: {rev}': 'Révision : {rev}',
    'Claim: {text}': 'Affirmation : {text}',
    'Sources: {urls}': 'Sources : {urls}',
    'Source: {url}': 'Source : {url}',
    'Quote: "{text}"': 'Citation : « {text} »',
    'Comments: {text}': 'Commentaires : {text}',
    'From the source': 'Extrait de la source',
    'Note: Combined sources are long, only partially checked.':
        'Note : Sources combinées longues, vérifiées partiellement seulement.',
    'Note: Source is long, only partially checked.':
        'Note : Source longue, vérifiée partiellement seulement.',
    'Tokens used: {input} input, {output} output':
        'Jetons utilisés : {input} en entrée, {output} en sortie',
    // Sidebar chrome and the state-driven panel
    'Settings': 'Paramètres',
    'Done': 'Terminé',
    'Open settings': 'Ouvrir les paramètres',
    'Upload PDF': 'Téléverser un PDF',
    'or paste the text below': 'ou collez le texte ci-dessous',
    'Click any citation number in the article to check whether its source actually supports the claim.':
        'Cliquez sur un numéro de référence dans l’article pour vérifier si sa source appuie réellement l’affirmation.',
    'Ready · free, no setup needed': 'Prêt · gratuit, aucune configuration',
    'Ready · using your API key': 'Prêt · avec votre clé API',
    'Add an API key in settings to start':
        'Ajoutez une clé API dans les paramètres pour commencer',
    'Checking citations…': 'Vérification des citations…',
    'Model: {model}': 'Modèle : {model}',
    // Verdict framing: the assessment is attributed, and each verdict says
    // what the editor should do next.
    'AI assessment': 'Évaluation par IA',
    'Read the source before changing the article — this is a machine reading, not a fact.':
        'Lisez la source avant de modifier l’article — il s’agit d’une lecture automatique, pas d’un fait.',
    'Spot-check the source yourself — this is a machine reading, not a fact.':
        'Vérifiez la source par vous-même — il s’agit d’une lecture automatique, pas d’un fait.',
    'The tool could not read this source. Try pasting the text or uploading a PDF.':
        'L’outil n’a pas pu lire cette source. Essayez de coller le texte ou de téléverser un PDF.',
    'How accurate is this?': 'Quelle est la fiabilité de cet outil ?',
    'Measured against 186 human-labelled citations, a "not supported" flag was confirmed by a reviewer roughly two thirds of the time. Treat every verdict as a reason to read the source, not as a conclusion.':
        'Sur 186 citations annotées par des humains, un signalement « non confirmée » a été validé par un relecteur dans environ deux tiers des cas. Considérez chaque verdict comme une raison de lire la source, et non comme une conclusion.',

    // Status strip
    'Could not extract claim text': 'Impossible d’extraire le texte de l’affirmation',
    'Skipped (claim too short to check)': 'Ignorée (affirmation trop courte pour être vérifiée)',
    'Skipped: the text before this citation ("{claim}") is too short to check as a claim.': 'Ignorée : le texte qui précède cette citation (« {claim} ») est trop court pour être vérifié comme une affirmation.',
    'The text before this citation is too short to check as a claim.': 'Le texte qui précède cette citation est trop court pour être vérifié comme une affirmation.',
    'No URL found in reference. Please paste the source text below.':
        'Aucune URL trouvée dans la référence. Veuillez coller le texte de la source ci-dessous.',
    'Google Books sources cannot be fetched. Please paste the source text below.':
        'Les sources Google Books ne peuvent pas être récupérées. Veuillez coller le texte de la source ci-dessous.',
    'Fetching source content...': 'Récupération du contenu de la source…',
    'Could not fetch source{status}{reason}. Please paste the source text below.':
        'Impossible de récupérer la source{status}{reason}. Veuillez coller le texte de la source ci-dessous.',
    'Source fetched. Ready to verify.': 'Source récupérée. Prêt à vérifier.',
    'Ready to verify claim against source': 'Prêt à vérifier l’affirmation par rapport à la source',
    'Error: {message}': 'Erreur : {message}',
    'Please enter some source text': 'Veuillez saisir un texte de source',
    'Source text loaded (trimmed to {count} characters). Ready to verify.':
        'Texte de la source chargé (tronqué à {count} caractères). Prêt à vérifier.',
    'Source text loaded. Ready to verify.': 'Texte de la source chargé. Prêt à vérifier.',
    'Cancelled': 'Annulé',
    'Please choose a PDF file.': 'Veuillez choisir un fichier PDF.',
    'Reading {name}…': 'Lecture de {name}…',
    'This PDF has no selectable text (it looks scanned). Please paste the relevant passage instead.':
        'Ce PDF ne contient pas de texte sélectionnable (il semble numérisé). Veuillez plutôt coller le passage concerné.',
    'Loaded text from {name}. Ready to verify.': 'Texte chargé depuis {name}. Prêt à vérifier.',
    'Could not read that PDF: {message}. Try pasting the text instead.':
        'Impossible de lire ce PDF : {message}. Essayez plutôt de coller le texte.',
    'Switched to {name}': 'Basculé vers {name}',
    'Paste replacement source text below, then click Load Text.':
        'Collez le texte de remplacement ci-dessous, puis cliquez sur « Charger le texte ».',
    'This provider does not require an API key.': 'Ce fournisseur ne nécessite pas de clé API.',
    'API key set successfully!': 'Clé API enregistrée !',
    'This provider does not use a stored API key.': 'Ce fournisseur n’utilise pas de clé API enregistrée.',
    'API key removed successfully!': 'Clé API supprimée !',
    'Missing API key (for this provider), claim, or source content':
        'Clé API (pour ce fournisseur), affirmation ou contenu de la source manquant',
    'Verifying claim against source...': 'Vérification de l’affirmation par rapport à la source…',
    'Verification complete!': 'Vérification terminée !',

    // Pre-filled wiki edit summary
    'source does not support claim (checked with [[User:Alaexis/AI_Source_Verification|Source Verifier]])':
        'la source n’appuie pas l’affirmation (vérifié avec [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]])',
    // Saved reports (core/saved-reports.js): the main view's list
    'Previous reports': 'Rapports précédents',
    'Saved in this browser only. Nothing is stored on the wiki.': 'Enregistrés dans ce navigateur uniquement. Rien n’est stocké sur le wiki.',
    '{time} · this revision': '{time} · cette révision',
    '{time} · revision {rev}': '{time} · révision {rev}',
    '{count} citation checked, {flagged} flagged': '{count} citation vérifiée, signalements : {flagged}',
    '{count} citations checked, {flagged} flagged': '{count} citations vérifiées, signalements : {flagged}',
    '{done} of {total} citations checked, {flagged} flagged': '{done} sur {total} citations vérifiées, signalements : {flagged}',
    'Interrupted': 'Interrompu',
    'In progress in another tab': 'En cours dans un autre onglet',
    'Interrupted after {done} of {total} citation': 'Interrompu après {done} sur {total} citation',
    'Interrupted after {done} of {total} citations': 'Interrompu après {done} sur {total} citations',
    'This report could not be saved in the browser.': 'Ce rapport n’a pas pu être enregistré dans le navigateur.',
};

// Spanish. es.wikipedia's interface deliberately avoids addressing the
// reader in any second person, because tú/vos/usted all carry regional
// baggage. Two registers do the work, and the split matters: an *action
// label* — button, link, menu item, input placeholder — takes a bare
// infinitive ("Subir archivo", "Buscar en Wikipedia"), but a *sentence* of
// running prose takes impersonal "se" ("Se puede hacer clic en…"), because
// a bare infinitive reads as a clipped fragment there. No tuteo, no
// possessive "tu", and «angle quotes» over "".
const ES_MESSAGES = {
    // Sidebar structure
    'Selected Claim': 'Afirmación seleccionada',
    'Click on a reference number [1] next to a claim to verify it against its source.':
        'Se puede hacer clic en un número de referencia [1] junto a una afirmación para verificarla con su fuente.',
    'Source Content': 'Contenido de la fuente',
    'No source loaded yet.': 'Todavía no se ha cargado ninguna fuente.',
    'Verification Result': 'Resultado de la verificación',

    // Buttons and inputs
    'Close': 'Cerrar',
    'Set API Key': 'Configurar la clave API',
    'Verify Claim': 'Verificar la afirmación',
    'Verifying...': 'Verificando…',
    'Change Key': 'Cambiar la clave',
    'Remove API Key': 'Eliminar la clave API',
    'Paste the source text here...': 'Pegar aquí el texto de la fuente…',
    'Load Text': 'Cargar el texto',
    'Cancel': 'Cancelar',
    'Paste source text manually': 'Pegar el texto de la fuente manualmente',
    'Replace the fetched source content with text you paste in (e.g., the full article from The Wikipedia Library)':
        'Sustituir el contenido obtenido de la fuente por un texto pegado manualmente (por ejemplo, el artículo completo de la Biblioteca de Wikipedia)',
    'Verify All Citations': 'Verificar todas las citas',
    'Stop': 'Detener',
    'Back to Report': 'Volver al informe',
    'Save': 'Guardar',
    'Give feedback': 'Enviar comentarios',

    // Feedback controls
    'Was this right?': '¿Es correcto?',
    'Yes': 'Sí',
    'No': 'No',
    'This verdict looks right': 'El veredicto parece correcto',
    'This verdict looks wrong': 'El veredicto parece incorrecto',
    'What should it have been?': '¿Cuál habría sido el veredicto correcto?',
    'Thanks — recorded.': 'Gracias, registrado.',
    'Could not record that, sorry.': 'No se ha podido registrar. Disculpas.',
    'Comment': 'Comentario',
    'Edit Section': 'Editar la sección',

    // Provider info
    '✓ Using your {name} API key': '✓ Usando la clave API de {name}',
    '✓ Free to use. Optional: ': '✓ Uso gratuito. Opcional: ',
    'add your {name} API key': 'añadir una clave API de {name}',
    '✓ Free to use': '✓ Uso gratuito',
    'API key configured for {name}': 'Clave API configurada para {name}',
    'API key required for {name}': 'Se necesita una clave API para {name}',
    'Version {version}': 'Versión {version}',
    'Changes and older versions': 'Cambios y versiones anteriores',
    'Results are logged for research. Your username is not recorded.':
        'Los resultados se registran con fines de investigación. El nombre de usuario no se registra.',
    'Claim scope': 'Alcance de la afirmación',
    'Full claim': 'Afirmación completa',
    'Last sentence only': 'Solo la última frase',
    '"Last sentence only" avoids flagging a multi-sentence claim as unsupported just because an earlier sentence lacks a citation.':
        'Con «Solo la última frase» se evita marcar como no respaldada una afirmación de varias frases solo porque a una frase anterior le falta una fuente.',
    'Rank problems by severity': 'Clasificar los problemas por gravedad',
    // Lead check (core/lead-check.js)
    'Verify All also checks each sentence of the lead against the rest of the article, since a lead statement may be sourced in the body instead. A lead citation found to support only part of its claim is then set aside rather than counted as a problem. A few extra model calls per article.':
        '«Verificar todas las citas» también compara cada oración de la introducción con el resto del artículo, ya que una afirmación de la introducción puede estar referenciada en el cuerpo del artículo. Una cita de la introducción que solo respalda parte de su afirmación se aparta entonces en lugar de contarse como un problema. Supone algunas llamadas adicionales al modelo por artículo.',
    'Check the lead against the body':
        'Comparar la introducción con el cuerpo del artículo',
    'This citation is in the lead, where a statement can be supported by the article body instead of its own citation. This verdict may only mean the source backs part of the sentence. Verify All Citations also checks the lead against the body.':
        'Esta cita está en la introducción, donde una afirmación puede estar respaldada por el cuerpo del artículo en lugar de por su propia cita. Este veredicto puede significar solo que la fuente respalda parte de la oración. «Verificar todas las citas» también compara la introducción con el cuerpo del artículo.',
    'Set aside: lead':
        'Apartada: introducción',
    'In the lead, a statement can be supported by the article body instead of its own citation, so a lead citation that backs only part of its claim, or none of it, is not counted as a problem. The lead check above covers what the body says. These are worth a look when the claim is contentious.':
        'En la introducción, una afirmación puede estar respaldada por el cuerpo del artículo en lugar de por su propia cita, así que una cita de la introducción que solo respalda parte de su afirmación, o nada de ella, no se cuenta como un problema. La comparación de arriba cubre lo que dice el cuerpo del artículo. Conviene revisarlas cuando la afirmación es polémica.',
    '{covered} of {total} lead sentences are covered in the body.':
        '{covered} de {total} oraciones de la introducción están cubiertas en el cuerpo del artículo.',
    'The body is long, so only the sections closest to the lead were sent. A sentence reported as not covered may be in a section that was left out.':
        'El cuerpo del artículo es largo, así que solo se enviaron las secciones más cercanas a la introducción. Una oración marcada como ausente del cuerpo puede estar en una sección que quedó fuera.',
    'Covered in the body ({count})':
        'Cubiertas en el cuerpo del artículo ({count})',
    'Lead vs body':
        'Introducción y cuerpo del artículo',
    'Contradicts the body':
        'Contradice el cuerpo del artículo',
    'Not covered in the body':
        'No está en el cuerpo del artículo',
    'From the body':
        'Del cuerpo del artículo',
    'Section: {section}':
        'Sección: {section}',
    'Checking the lead against the body':
        'Comparando la introducción con el cuerpo del artículo',
    '! Lead sentence !! Finding !! Quote from the body !! Comments':
        '! Oración de la introducción !! Hallazgo !! Cita del cuerpo del artículo !! Comentarios',
    'Lead sentence: {text}':
        'Oración de la introducción: {text}',
    'This article has no body to check the lead against.':
        'Este artículo no tiene cuerpo con el que comparar la introducción.',
    '{count} lead citation set aside':
        '{count} cita de la introducción apartada',
    '{count} lead citations set aside':
        '{count} citas de la introducción apartadas',
    'Citations':
        'Citas',
    'Details':
        'Detalles',
    'Edit section':
        'Editar la sección',
    'Back':
        'Volver',
    'Copy report':
        'Copiar el informe',
    'Wikitext':
        'Wikitexto',
    'Plain text':
        'Texto sin formato',
    '{count} hidden by filter':
        '{count} ocultas por el filtro',
    'runs after the citations':
        'después de las citas',
    'checking, {done} of {total}':
        'comprobando, {done} de {total}',
    '{covered} of {total} sentences covered':
        '{covered} de {total} oraciones cubiertas',
    'not checked (stopped)':
        'sin comprobar (detenido)',
    '{count} lead sentence could not be checked.':
        'No se pudo comprobar {count} oración de la introducción.',
    '{count} lead sentences could not be checked.':
        'No se pudieron comprobar {count} oraciones de la introducción.',
    '{count} lead citation was set aside: its source backs only part of its claim, which in the lead the body may cover.':
        'Se apartó {count} cita de la introducción: su fuente solo respalda parte de su afirmación, y en la introducción el resto puede estar cubierto por el cuerpo del artículo.',
    '{count} lead citations were set aside: their sources back only part of their claims, which in the lead the body may cover.':
        'Se apartaron {count} citas de la introducción: sus fuentes solo respaldan parte de sus afirmaciones, y en la introducción el resto puede estar cubierto por el cuerpo del artículo.',
    // Uncited-text check (core/uncited-check.js)
    'Check uncited text against general knowledge':
        'Contrastar el texto sin referencias con el conocimiento general',
    'With a free provider this check runs on {model}; with a provider that uses an API key of its own, on that provider\'s model.':
        'Con un proveedor gratuito, esta revisión usa {model}; con un proveedor que usa una clave API propia, el modelo de ese proveedor.',
    'Verify All also checks the sentences that have no citation against the model\'s general knowledge, and lists up to three that look wrong, so a source can be found for them. The model can be wrong about a correct sentence, so this is a prompt to look, not a finding. A few extra model calls per article.':
        '«Verificar todas las citas» también contrasta las oraciones sin referencias con el conocimiento general del modelo y señala hasta tres que parecen erróneas, para que se les busque una fuente. El modelo puede equivocarse con una oración correcta, así que es una invitación a revisar, no un hallazgo. Supone algunas llamadas adicionales al modelo por artículo.',
    'Uncited text':
        'Texto sin referencias',
    '{count} of {total} sentences may be wrong':
        '{count} de {total} oraciones pueden ser erróneas',
    'nothing found in {total} sentences':
        'nada encontrado en {total} oraciones',
    'no uncited sentences to check':
        'no hay oraciones sin referencia que verificar',
    'could not read the article text':
        'no se pudo leer el texto del artículo',
    'nothing found in {checked} of {total} sentences':
        'nada encontrado en {checked} de {total} oraciones',
    'Checked with {model}, against its general knowledge rather than a source. A finding is a reason to look for a source before changing anything.':
        'Revisado con {model}, a partir de su conocimiento general y no de una fuente. Un hallazgo es motivo para buscar una fuente antes de cambiar nada.',
    'Only the first {count} of {total} sentences with no citation were checked.':
        'Solo se revisaron las primeras {count} de {total} oraciones sin referencias.',
    'Stopped after {done} of {total} sentences.':
        'Se detuvo tras {done} de {total} oraciones.',
    '{count} sentence with no citation could not be checked.':
        'No se pudo revisar {count} oración sin referencias.',
    '{count} sentences with no citation could not be checked.':
        'No se pudieron revisar {count} oraciones sin referencias.',
    'Doubted: “{text}”':
        'Puesto en duda: «{text}»',
    'No citation, may be wrong':
        'Sin referencias, puede ser errónea',
    'Run only this check on this article':
        'Ejecutar solo esta comprobación en este artículo',
    'A check is already running.':
        'Ya hay una comprobación en curso.',
    'Paragraphs read: {paragraphs}; sentences: {sentences} ({cited} with a citation, {uncited} without).':
        'Párrafos leídos: {paragraphs}; oraciones: {sentences} ({cited} con referencia, {uncited} sin ella).',
    'Left out: {short} too short, {leadIns} introducing a list or quotation.':
        'Descartadas: {short} demasiado cortas, {leadIns} que introducen una lista o una cita.',
    'Model calls: {calls} ({failed} failed); sentences flagged: {flagged}, shown: {shown}.':
        'Llamadas al modelo: {calls} ({failed} fallidas); oraciones señaladas: {flagged}, mostradas: {shown}.',
    'Sentences checked ({count})':
        'Oraciones comprobadas ({count})',
    'Checking uncited text':
        'Revisando el texto sin referencias',
    'Check flagged citations against general knowledge':
        'Contrastar las referencias señaladas con el conocimiento general',
    'Verify All also asks the model, without showing it the source, whether it has a reason to believe each flagged claim is wrong. Those it doubts get a small "?", with its reason in the details, and come first among equally serious problems under "Most serious first". The others are left as they are: not being doubted does not make a claim true. A few extra model calls per article.':
        '«Verificar todas las citas» también pregunta al modelo, sin mostrarle la fuente, si tiene motivos para creer que cada afirmación señalada es errónea. Las que pone en duda reciben un pequeño «?», con su motivo en los detalles, y aparecen primero entre los problemas de igual gravedad en el orden «Los más graves primero». Las demás quedan como están: que el modelo no dude de una afirmación no la hace verdadera. Se hacen algunas llamadas más al modelo por artículo.',
    'Checking flagged claims against general knowledge':
        'Contrastando las afirmaciones señaladas con el conocimiento general',
    'Without reading the source, the model believes: {comment}':
        'Sin leer la fuente, el modelo considera: {comment}',
    'Without reading the source, the model doubts this claim':
        'Sin leer la fuente, el modelo pone en duda esta afirmación',
    'Runs one more check on each flagged citation to tell a contradicted key fact from a missing minor detail. Costs one extra model call per flagged citation.':
        'Hace una comprobación más en cada cita señalada para distinguir un hecho clave contradicho de un detalle menor ausente. Supone una llamada adicional al modelo por cada cita señalada.',
    'Checking severity…': 'Evaluando la gravedad…',
    'Checking severity of [{num}]': 'Evaluando la gravedad de [{num}]',
    'Severity': 'Gravedad',
    'Key fact contradicted': 'Hecho clave contradicho',
    'Detail contradicted': 'Detalle contradicho',
    'Key fact not in source': 'Hecho clave ausente en la fuente',
    'Only a minor detail missing': 'Solo falta un detalle menor',
    'Unclear: source only partly read': 'Incierto: la fuente solo se leyó en parte',
    'Unclear: not every cited source was read': 'Incierto: no se leyeron todas las fuentes citadas',
    'Second check found it supported': 'La segunda comprobación la considera respaldada',
    'Not ranked': 'Sin clasificar',
    'Contradicted': 'Contradicho',
    'Not in source': 'No está en la fuente',
    '(minor)': '(menor)',
    'Order': 'Orden',
    'Article order': 'Orden del artículo',
    'Most serious first': 'Los más graves primero',

    // Verifier tab + first-run notification
    'Verify': 'Verificar',
    'Verify claims against sources': 'Verificar afirmaciones con sus fuentes',
    'Source Verifier': 'Source Verifier',
    'Source Verifier installed — click the ':
        'Source Verifier instalado: la pestaña ',
    ' tab to get started.': ' permite empezar.',

    // Source display
    '✓ PDF content extracted{pageInfo}': '✓ Contenido del PDF extraído{pageInfo}',
    ' (page {page} of {total})': ' (página {page} de {total})',
    ' ({pages} pages)': ' ({pages} páginas)',
    '✓ Content fetched successfully': '✓ Contenido obtenido correctamente',
    'Content will be fetched by AI during verification.':
        'La IA obtendrá el contenido durante la verificación.',
    '⚠ The source is long and can only be checked partially.':
        '⚠ La fuente es extensa y solo puede comprobarse parcialmente.',
    'Source URL:': 'URL de la fuente:',
    'No URL found. Please paste the source text below:':
        'No se ha encontrado ninguna URL; el texto de la fuente puede pegarse a continuación:',
    'Manual Source Text:': 'Texto de la fuente introducido manualmente:',
    'No source loaded.': 'No hay ninguna fuente cargada.',
    'Click "Verify Claim" to verify the selected claim against the source.':
        'Al hacer clic en «Verificar la afirmación» se comprueba la afirmación seleccionada con la fuente.',
    'Part of a group of {count} citations: {numbers}':
        'Forma parte de un grupo de {count} citas: {numbers}',

    // Verdicts (full, shown for a single verification)
    'SUPPORTED': 'RESPALDADA',
    'PARTIALLY SUPPORTED': 'PARCIALMENTE RESPALDADA',
    'NOT SUPPORTED': 'NO RESPALDADA',
    'SOURCE UNAVAILABLE': 'FUENTE NO DISPONIBLE',
    'ERROR': 'ERROR',
    // Verdicts (short, shown on report cards/chips)
    'Supported': 'Respaldada',
    'Partial': 'Parcial',
    'Not Supported': 'No respaldada',
    'Unavailable': 'No disponible',
    // Reason tag on a 'not supported' verdict
    'Contradiction': 'Contradicción',
    'Omission': 'Omisión',

    // Report progress
    'Checking citation [{num}]': 'Comprobando la cita [{num}]',
    'Fetching source for [{num}]': 'Obteniendo la fuente de [{num}]',
    'Verifying citation [{num}]': 'Verificando la cita [{num}]',
    'Rate limited, retrying in {secs}s...':
        'Límite de solicitudes alcanzado, reintentando en {secs} s…',
    'Checking combined sources {token}': 'Comprobando las fuentes combinadas {token}',
    'Cancelled after {done} of {total} citations': 'Cancelado tras {done} de {total} citas',
    'Cancelled after {done} of {total} citation': 'Cancelado tras {done} de {total} cita',
    ' · ~{duration} remaining': ' · ~{duration} restante',
    '{s}s': '{s} s',
    '{m}m {s}s': '{m} min {s} s',

    // Report summary
    'supported': 'respaldadas',
    'partial': 'parciales',
    'not supported': 'no respaldadas',
    'unavailable': 'no disponibles',
    'errors': 'errores',
    'skipped': 'omitidas',
    'Skipped': 'Omitida',
    'Show {label} citations': 'Mostrar las citas «{label}»',
    'Hide {label} citations': 'Ocultar las citas «{label}»',
    '{count} citations checked': '{count} citas comprobadas',
    '{count} citation checked': '{count} cita comprobada',
    '{citations} citations across {claims} claims':
        '{citations} citas repartidas en {claims} afirmaciones',
    '{citations} citations across {claims} claim':
        '{citations} citas repartidas en {claims} afirmación',
    ' · {input} input + {output} output tokens':
        ' · {input} tokens de entrada + {output} de salida',
    'Revision: ': 'Revisión: ',

    // Report cards / groups
    '⚠ Source is long, only partially checked.':
        '⚠ La fuente es extensa; solo se ha comprobado parcialmente.',
    '⚠ Combined sources are long, only partially checked.':
        '⚠ Las fuentes combinadas son extensas; solo se han comprobado parcialmente.',
    'Checking combined sources…': 'Comprobando las fuentes combinadas…',
    'All citations are hidden by the current filters. Click a filter above to show them.':
        'Los filtros actuales ocultan todas las citas. Se puede hacer clic en uno de los filtros de arriba para mostrarlas.',

    // Notifications / dialogs
    'Report copied to clipboard!': '¡Informe copiado al portapapeles!',
    'No citations found on this page.': 'No se han encontrado citas en esta página.',
    'Are you sure you want to remove the stored API key?':
        '¿Eliminar la clave API guardada?',
    'Enter your {name} API Key...': 'Introducir la clave API de {name}…',
    'Set {name} API Key': 'Configurar la clave API de {name}',
    'Enter your {name} API Key to enable source verification:':
        'Se necesita la clave API de {name} para activar la verificación de fuentes:',
    'Estimated time: ~{minutes} minutes.\n\nContinue?':
        'Tiempo estimado: ~{minutes} minutos.\n\n¿Continuar?',
    'Estimated time: ~{minutes} minute.\n\nContinue?':
        'Tiempo estimado: ~{minutes} minuto.\n\n¿Continuar?',

    // Generated result comments
    'No URL found in reference': 'No se ha encontrado ninguna URL en la referencia',
    'None of the grouped sources could be retrieved.':
        'No se ha podido obtener ninguna de las fuentes del grupo.',
    'Could not fetch source content': 'No se ha podido obtener el contenido de la fuente',

    // Exported reports (wikitext + plain text)
    'Citation verification report': 'Informe de verificación de citas',
    'This is an experimental check of the article sources by [[User:Alaexis/AI_Source_Verification|Source Verifier]]. Treat it with caution, be aware of its [[User:Alaexis/AI_Source_Verification#Limitations|limitations]] and feel free to leave feedback at [[User_talk:Alaexis/AI_Source_Verification|the talk page]].':
        'Esta es una comprobación experimental de las fuentes del artículo hecha por [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]]. Conviene tomarla con cautela y tener en cuenta sus [[:en:User:Alaexis/AI_Source_Verification#Limitations|limitaciones]]; los comentarios son bienvenidos en [[:en:User_talk:Alaexis/AI_Source_Verification|la página de discusión]].',
    'Revision checked: ': 'Revisión comprobada: ',
    '! # !! Claim !! Verdict !! Source !! Quote !! Comments':
        '! # !! Afirmación !! Veredicto !! Fuente !! Cita !! Comentarios',
    '{{tick}} Supported': '{{tick}} Respaldada',
    '{{bang}} Partially supported': '{{bang}} Parcialmente respaldada',
    '{{cross}} Not supported': '{{cross}} No respaldada',
    '{{hmmm}} Source unavailable': '{{hmmm}} Fuente no disponible',
    "''(Combined sources are long, only partially checked.)''":
        "''(Las fuentes combinadas son extensas; solo se han comprobado parcialmente.)''",
    "''(Source is long, only partially checked.)''":
        "''(La fuente es extensa; solo se ha comprobado parcialmente.)''",
    '(combined)': '(combinada)',
    // Link text for the source column of the wikitext table: [url source]
    'source': 'fuente',
    "'''Summary:''' {supported} supported, {partial} partially supported, {notSupported} not supported, {unavailable} source unavailable out of {claims}.":
        "'''Resumen:''' {supported} respaldadas, {partial} parcialmente respaldadas, {notSupported} no respaldadas, {unavailable} con la fuente no disponible, de un total de {claims}.",
    'Not checked: {count} (claim too short, or the check failed).': 'Sin verificar: {count} (afirmación demasiado corta o fallo de la verificación).',
    '{count} citations': '{count} citas',
    '{count} citation': '{count} cita',
    '{claims} claims ({citations} citations)': '{claims} afirmaciones ({citations} citas)',
    '{claims} claim ({citations} citations)': '{claims} afirmación ({citations} citas)',
    'a PublicAI-hosted open-source LLM': 'un LLM de código abierto alojado por PublicAI',
    'a HuggingFace-hosted open-source LLM ({model})':
        'un LLM de código abierto alojado por HuggingFace ({model})',
    'a Wikimedia Lift Wing-hosted open-source LLM ({model})':
        'un LLM de código abierto alojado por Wikimedia Lift Wing ({model})',
    'Generated by [[User:Alaexis/AI_Source_Verification|Source Verifier]] {version} using {model} on ~~~~~.':
        'Generado por [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]] {version} con {model} el ~~~~~.',
    ' Tokens used: {input} input, {output} output.':
        ' Tokens utilizados: {input} de entrada, {output} de salida.',
    'Citation Verification Report: {title}': 'Informe de verificación de citas: {title}',
    'Provider: {name}': 'Proveedor: {name}',
    'Revision: {rev}': 'Revisión: {rev}',
    'Claim: {text}': 'Afirmación: {text}',
    'Sources: {urls}': 'Fuentes: {urls}',
    'Source: {url}': 'Fuente: {url}',
    'Quote: "{text}"': 'Cita: «{text}»',
    'Comments: {text}': 'Comentarios: {text}',
    'From the source': 'Extracto de la fuente',
    'Note: Combined sources are long, only partially checked.':
        'Nota: Las fuentes combinadas son extensas; solo se han comprobado parcialmente.',
    'Note: Source is long, only partially checked.':
        'Nota: La fuente es extensa; solo se ha comprobado parcialmente.',
    'Tokens used: {input} input, {output} output':
        'Tokens utilizados: {input} de entrada, {output} de salida',
    // Sidebar chrome and the state-driven panel
    'Settings': 'Configuración',
    'Done': 'Hecho',
    'Open settings': 'Abrir la configuración',
    'Upload PDF': 'Subir un PDF',
    'or paste the text below': 'o pegar el texto a continuación',
    'Click any citation number in the article to check whether its source actually supports the claim.':
        'Se puede hacer clic en cualquier número de cita del artículo para comprobar si su fuente respalda realmente la afirmación.',
    'Ready · free, no setup needed': 'Listo · gratuito, sin configuración',
    'Ready · using your API key': 'Listo · con la clave API configurada',
    'Add an API key in settings to start':
        'Añadir una clave API en la configuración para empezar',
    'Checking citations…': 'Comprobando las citas…',
    'Model: {model}': 'Modelo: {model}',
    // Verdict framing: the assessment is attributed, and each verdict says
    // what the editor should do next.
    'AI assessment': 'Evaluación de la IA',
    'Read the source before changing the article — this is a machine reading, not a fact.':
        'Conviene leer la fuente antes de modificar el artículo: es una lectura automática, no un hecho.',
    'Spot-check the source yourself — this is a machine reading, not a fact.':
        'Conviene comprobar la fuente personalmente: es una lectura automática, no un hecho.',
    'The tool could not read this source. Try pasting the text or uploading a PDF.':
        'La herramienta no ha podido leer esta fuente. Se puede pegar el texto o subir un PDF.',
    'How accurate is this?': '¿Qué fiabilidad tiene?',
    'Measured against 186 human-labelled citations, a "not supported" flag was confirmed by a reviewer roughly two thirds of the time. Treat every verdict as a reason to read the source, not as a conclusion.':
        'Sobre 186 citas etiquetadas por personas, un aviso de «no respaldada» fue confirmado por un revisor en aproximadamente dos tercios de los casos. Conviene considerar cada veredicto como un motivo para leer la fuente, no como una conclusión.',

    // Status strip
    'Could not extract claim text': 'No se ha podido extraer el texto de la afirmación',
    'Skipped (claim too short to check)': 'Omitida (afirmación demasiado corta para verificarla)',
    'Skipped: the text before this citation ("{claim}") is too short to check as a claim.': 'Omitida: el texto que precede a esta cita («{claim}») es demasiado corto para verificarlo como afirmación.',
    'The text before this citation is too short to check as a claim.': 'El texto que precede a esta cita es demasiado corto para verificarlo como afirmación.',
    'No URL found in reference. Please paste the source text below.':
        'No se ha encontrado ninguna URL en la referencia; el texto de la fuente puede pegarse a continuación.',
    'Google Books sources cannot be fetched. Please paste the source text below.':
        'Las fuentes de Google Books no se pueden obtener; el texto de la fuente puede pegarse a continuación.',
    'Fetching source content...': 'Obteniendo el contenido de la fuente…',
    'Could not fetch source{status}{reason}. Please paste the source text below.':
        'No se ha podido obtener la fuente{status}{reason}; el texto de la fuente puede pegarse a continuación.',
    'Source fetched. Ready to verify.': 'Fuente obtenida. Todo listo para verificar.',
    'Ready to verify claim against source': 'Todo listo para verificar la afirmación con la fuente',
    'Error: {message}': 'Error: {message}',
    'Please enter some source text': 'Hace falta introducir el texto de la fuente',
    'Source text loaded (trimmed to {count} characters). Ready to verify.':
        'Texto de la fuente cargado (recortado a {count} caracteres). Todo listo para verificar.',
    'Source text loaded. Ready to verify.': 'Texto de la fuente cargado. Todo listo para verificar.',
    'Cancelled': 'Cancelado',
    'Please choose a PDF file.': 'Hace falta elegir un archivo PDF.',
    'Reading {name}…': 'Leyendo {name}…',
    'This PDF has no selectable text (it looks scanned). Please paste the relevant passage instead.':
        'Este PDF no tiene texto seleccionable (parece escaneado); conviene pegar el fragmento correspondiente.',
    'Loaded text from {name}. Ready to verify.': 'Texto cargado desde {name}. Todo listo para verificar.',
    'Could not read that PDF: {message}. Try pasting the text instead.':
        'No se ha podido leer el PDF: {message}. Se puede pegar el texto en su lugar.',
    'Switched to {name}': 'Se ha cambiado a {name}',
    'Paste replacement source text below, then click Load Text.':
        'El texto de sustitución puede pegarse a continuación y cargarse con «Cargar el texto».',
    'This provider does not require an API key.': 'Este proveedor no necesita una clave API.',
    'API key set successfully!': '¡Clave API guardada!',
    'This provider does not use a stored API key.': 'Este proveedor no usa ninguna clave API guardada.',
    'API key removed successfully!': '¡Clave API eliminada!',
    'Missing API key (for this provider), claim, or source content':
        'Falta la clave API (para este proveedor), la afirmación o el contenido de la fuente',
    'Verifying claim against source...': 'Verificando la afirmación con la fuente…',
    'Verification complete!': '¡Verificación completada!',

    // Pre-filled wiki edit summary
    'source does not support claim (checked with [[User:Alaexis/AI_Source_Verification|Source Verifier]])':
        'la fuente no respalda la afirmación (comprobado con [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]])',
    // Saved reports (core/saved-reports.js): the main view's list
    'Previous reports': 'Informes anteriores',
    'Saved in this browser only. Nothing is stored on the wiki.': 'Guardados solo en este navegador. No se guarda nada en el wiki.',
    '{time} · this revision': '{time} · esta revisión',
    '{time} · revision {rev}': '{time} · revisión {rev}',
    '{count} citation checked, {flagged} flagged': '{count} cita comprobada, señaladas: {flagged}',
    '{count} citations checked, {flagged} flagged': '{count} citas comprobadas, señaladas: {flagged}',
    '{done} of {total} citations checked, {flagged} flagged': '{done} de {total} citas comprobadas, señaladas: {flagged}',
    'Interrupted': 'Interrumpido',
    'In progress in another tab': 'En curso en otra pestaña',
    'Interrupted after {done} of {total} citation': 'Interrumpido tras {done} de {total} cita',
    'Interrupted after {done} of {total} citations': 'Interrumpido tras {done} de {total} citas',
    'This report could not be saved in the browser.': 'No se ha podido guardar este informe en el navegador.',
};

// Russian. Standard MediaWiki UI register: imperative verb forms for
// actions ("Нажмите", "Введите", "Сохранить") rather than a marked
// second-person pronoun — this matches ru.wikipedia's own interface and
// has none of the tú/vos/usted ambiguity that shapes the Spanish table.
const RU_MESSAGES = {
    // Sidebar structure
    'Selected Claim': 'Выбранное утверждение',
    'Click on a reference number [1] next to a claim to verify it against its source.':
        'Нажмите на номер сноски [1] рядом с утверждением, чтобы проверить его по источнику.',
    'Source Content': 'Содержимое источника',
    'No source loaded yet.': 'Источник ещё не загружен.',
    'Verification Result': 'Результат проверки',

    // Buttons and inputs
    'Close': 'Закрыть',
    'Set API Key': 'Указать ключ API',
    'Verify Claim': 'Проверить утверждение',
    'Verifying...': 'Проверка…',
    'Change Key': 'Изменить ключ',
    'Remove API Key': 'Удалить ключ API',
    'Paste the source text here...': 'Вставьте сюда текст источника…',
    'Load Text': 'Загрузить текст',
    'Cancel': 'Отмена',
    'Paste source text manually': 'Вставить текст источника вручную',
    'Replace the fetched source content with text you paste in (e.g., the full article from The Wikipedia Library)':
        'Заменить полученное содержимое источника вставленным текстом (например, полной статьёй из Библиотеки Википедии)',
    'Verify All Citations': 'Проверить все сноски',
    'Stop': 'Остановить',
    'Back to Report': 'Вернуться к отчёту',
    'Save': 'Сохранить',
    'Give feedback': 'Оставить отзыв',

    // Feedback controls
    'Was this right?': 'Это верно?',
    'Yes': 'Да',
    'No': 'Нет',
    'This verdict looks right': 'Вердикт выглядит верным',
    'This verdict looks wrong': 'Вердикт выглядит неверным',
    'What should it have been?': 'Каким должен был быть вердикт?',
    'Thanks — recorded.': 'Спасибо — записано.',
    'Could not record that, sorry.': 'Не удалось это записать, извините.',
    'Comment': 'Комментарий',
    'Edit Section': 'Редактировать раздел',

    // Provider info
    '✓ Using your {name} API key': '✓ Используется ваш ключ API {name}',
    '✓ Free to use. Optional: ': '✓ Бесплатно. По желанию: ',
    'add your {name} API key': 'добавить ключ API {name}',
    '✓ Free to use': '✓ Бесплатно',
    'API key configured for {name}': 'Ключ API настроен для {name}',
    'API key required for {name}': 'Для {name} требуется ключ API',
    'Version {version}': 'Версия {version}',
    'Changes and older versions': 'Изменения и прежние версии',
    'Results are logged for research. Your username is not recorded.':
        'Результаты записываются для улучшения работы приложения. Имя пользователя не сохраняется.',
    'Claim scope': 'Границы проверяемого текста',
    'Full claim': 'До предыдущей сноски или начала абзаца',
    'Last sentence only': 'Только последнее предложение',
    '"Last sentence only" avoids flagging a multi-sentence claim as unsupported just because an earlier sentence lacks a citation.':
        '«Только последнее предложение» позволяет не помечать утверждение из нескольких предложений как неподтверждённое только потому, что в одном из предыдущих предложений нет сноски.',
    'Rank problems by severity': 'Оценивать серьёзность проблем',
    // Lead check (core/lead-check.js)
    'Verify All also checks each sentence of the lead against the rest of the article, since a lead statement may be sourced in the body instead. A lead citation found to support only part of its claim is then set aside rather than counted as a problem. A few extra model calls per article.':
        '«Проверить все сноски» также сверяет каждое предложение преамбулы с остальной статьёй: утверждение в преамбуле может подтверждаться источниками в основном тексте. Сноска в преамбуле, подтверждающая лишь часть утверждения, тогда откладывается, а не считается проблемой. Несколько дополнительных обращений к модели на статью.',
    'Check the lead against the body':
        'Сверить преамбулу с основным текстом',
    'This citation is in the lead, where a statement can be supported by the article body instead of its own citation. This verdict may only mean the source backs part of the sentence. Verify All Citations also checks the lead against the body.':
        'Эта сноска стоит в преамбуле, где утверждение может подтверждаться основным текстом статьи, а не собственной сноской. Этот вердикт может означать лишь, что источник подтверждает часть предложения. «Проверить все сноски» также сверяет преамбулу с основным текстом.',
    'Set aside: lead':
        'Отложено: преамбула',
    'In the lead, a statement can be supported by the article body instead of its own citation, so a lead citation that backs only part of its claim, or none of it, is not counted as a problem. The lead check above covers what the body says. These are worth a look when the claim is contentious.':
        'В преамбуле утверждение может подтверждаться основным текстом статьи, а не собственной сноской, поэтому сноска в преамбуле, подтверждающая лишь часть утверждения или ничего из него, не считается проблемой. Сверка выше показывает, что сказано в основном тексте. Эти сноски стоит посмотреть, если утверждение спорное.',
    '{covered} of {total} lead sentences are covered in the body.':
        'Основной текст подтверждает предложений преамбулы: {covered} из {total}.',
    'The body is long, so only the sections closest to the lead were sent. A sentence reported as not covered may be in a section that was left out.':
        'Основной текст длинный, поэтому отправлены только разделы, ближайшие к преамбуле. Предложение, отмеченное как отсутствующее в основном тексте, может быть в пропущенном разделе.',
    'Covered in the body ({count})':
        'Подтверждено основным текстом ({count})',
    'Lead vs body':
        'Преамбула и основной текст',
    'Contradicts the body':
        'Противоречит основному тексту',
    'Not covered in the body':
        'Нет в основном тексте',
    'From the body':
        'Из основного текста',
    'Section: {section}':
        'Раздел: {section}',
    'Checking the lead against the body':
        'Сверка преамбулы с основным текстом',
    '! Lead sentence !! Finding !! Quote from the body !! Comments':
        '! Предложение преамбулы !! Результат !! Цитата из основного текста !! Комментарии',
    'Lead sentence: {text}':
        'Предложение преамбулы: {text}',
    'This article has no body to check the lead against.':
        'В этой статье нет основного текста, с которым можно сверить преамбулу.',
    '{count} lead citation set aside':
        'Отложено сносок в преамбуле: {count}',
    '{count} lead citations set aside':
        'Отложено сносок в преамбуле: {count}',
    'Citations':
        'Сноски',
    'Details':
        'Подробности',
    'Edit section':
        'Редактировать раздел',
    'Back':
        'Назад',
    'Copy report':
        'Скопировать отчёт',
    'Wikitext':
        'Викитекст',
    'Plain text':
        'Обычный текст',
    '{count} hidden by filter':
        'Скрыто фильтром: {count}',
    'runs after the citations':
        'после сносок',
    'checking, {done} of {total}':
        'проверка: {done} из {total}',
    '{covered} of {total} sentences covered':
        'подтверждено: {covered} из {total}',
    'not checked (stopped)':
        'не проверено (остановлено)',
    '{count} lead sentence could not be checked.':
        'Не удалось проверить предложений преамбулы: {count}.',
    '{count} lead sentences could not be checked.':
        'Не удалось проверить предложений преамбулы: {count}.',
    '{count} lead citation was set aside: its source backs only part of its claim, which in the lead the body may cover.':
        'Отложено сносок в преамбуле: {count}. Их источники подтверждают лишь часть утверждения, а в преамбуле остальное может подтверждаться основным текстом.',
    '{count} lead citations were set aside: their sources back only part of their claims, which in the lead the body may cover.':
        'Отложено сносок в преамбуле: {count}. Их источники подтверждают лишь часть утверждений, а в преамбуле остальное может подтверждаться основным текстом.',
    // Uncited-text check (core/uncited-check.js)
    'Check uncited text against general knowledge':
        'Проверять текст без сносок по общим знаниям',
    'With a free provider this check runs on {model}; with a provider that uses an API key of its own, on that provider\'s model.':
        'С бесплатным провайдером эта проверка использует {model}, а с провайдером, работающим по собственному API-ключу, — модель этого провайдера.',
    'Verify All also checks the sentences that have no citation against the model\'s general knowledge, and lists up to three that look wrong, so a source can be found for them. The model can be wrong about a correct sentence, so this is a prompt to look, not a finding. A few extra model calls per article.':
        '«Проверить все сноски» также сверяет предложения без сносок с общими знаниями модели и показывает до трёх, которые выглядят ошибочными, чтобы для них можно было найти источник. Модель может ошибиться и в верном предложении, поэтому это повод проверить, а не вывод. Несколько дополнительных запросов к модели на статью.',
    'Uncited text':
        'Текст без сносок',
    '{count} of {total} sentences may be wrong':
        'возможно, неверно: {count} из {total}',
    'nothing found in {total} sentences':
        'ничего не найдено (предложений: {total})',
    'no uncited sentences to check':
        'нет предложений без сносок',
    'could not read the article text':
        'не удалось прочитать текст статьи',
    'nothing found in {checked} of {total} sentences':
        'ничего не найдено (проверено предложений: {checked} из {total})',
    'Checked with {model}, against its general knowledge rather than a source. A finding is a reason to look for a source before changing anything.':
        'Проверено моделью {model} по её общим знаниям, а не по источнику. Найденное — повод поискать источник, прежде чем что-либо менять.',
    'Only the first {count} of {total} sentences with no citation were checked.':
        'Проверены только первые предложения без сносок: {count} из {total}.',
    'Stopped after {done} of {total} sentences.':
        'Остановлено после предложений: {done} из {total}.',
    '{count} sentence with no citation could not be checked.':
        'Не удалось проверить предложений без сносок: {count}.',
    '{count} sentences with no citation could not be checked.':
        'Не удалось проверить предложений без сносок: {count}.',
    'Doubted: “{text}”':
        'Под сомнением: «{text}»',
    'No citation, may be wrong':
        'Без сноски, возможно, неверно',
    'Run only this check on this article':
        'Запустить только эту проверку для этой статьи',
    'A check is already running.':
        'Проверка уже идёт.',
    'Paragraphs read: {paragraphs}; sentences: {sentences} ({cited} with a citation, {uncited} without).':
        'Прочитано абзацев: {paragraphs}; предложений: {sentences} (со сноской: {cited}, без сноски: {uncited}).',
    'Left out: {short} too short, {leadIns} introducing a list or quotation.':
        'Не проверялись: слишком короткие — {short}, вводящие список или цитату — {leadIns}.',
    'Model calls: {calls} ({failed} failed); sentences flagged: {flagged}, shown: {shown}.':
        'Обращений к модели: {calls} (неудачных: {failed}); отмечено предложений: {flagged}, показано: {shown}.',
    'Sentences checked ({count})':
        'Проверенные предложения ({count})',
    'Checking uncited text':
        'Проверка текста без сносок',
    'Check flagged citations against general knowledge':
        'Проверять отмеченные сноски по общим знаниям',
    'Verify All also asks the model, without showing it the source, whether it has a reason to believe each flagged claim is wrong. Those it doubts get a small "?", with its reason in the details, and come first among equally serious problems under "Most serious first". The others are left as they are: not being doubted does not make a claim true. A few extra model calls per article.':
        '«Проверить все сноски» также спрашивает модель, не показывая ей источник, есть ли у неё основания считать каждое отмеченное утверждение ошибочным. Те, в которых она сомневается, получают маленький знак «?» (её довод — в подробностях) и при порядке «Сначала серьёзные» идут первыми среди проблем той же серьёзности. Остальные остаются как есть: то, что модель не сомневается в утверждении, не делает его верным. Несколько дополнительных обращений к модели на статью.',
    'Checking flagged claims against general knowledge':
        'Проверка отмеченных утверждений по общим знаниям',
    'Without reading the source, the model believes: {comment}':
        'Не читая источник, модель считает: {comment}',
    'Without reading the source, the model doubts this claim':
        'Не читая источник, модель сомневается в этом утверждении',
    'Runs one more check on each flagged citation to tell a contradicted key fact from a missing minor detail. Costs one extra model call per flagged citation.':
        'Проводит дополнительную проверку каждой проблемной сноски, чтобы отличить опровергнутый ключевой факт от отсутствующей второстепенной детали. Требует одного дополнительного запроса к модели на каждую такую сноску.',
    'Checking severity…': 'Оценка серьёзности…',
    'Checking severity of [{num}]': 'Оценка серьёзности [{num}]',
    'Severity': 'Серьёзность',
    'Key fact contradicted': 'Ключевой факт опровергнут',
    'Detail contradicted': 'Деталь опровергнута',
    'Key fact not in source': 'Ключевого факта нет в источнике',
    'Only a minor detail missing': 'Не хватает только второстепенной детали',
    'Unclear: source only partly read': 'Неясно: источник прочитан не полностью',
    'Unclear: not every cited source was read': 'Неясно: прочитаны не все указанные источники',
    'Second check found it supported': 'Повторная проверка нашла подтверждение',
    'Not ranked': 'Не оценено',
    'Contradicted': 'Опровергнуто',
    'Not in source': 'Нет в источнике',
    '(minor)': '(второстепенное)',
    'Order': 'Порядок',
    'Article order': 'Как в статье',
    'Most serious first': 'Сначала серьёзные',

    // Verifier tab + first-run notification
    'Verify': 'Проверка',
    'Verify claims against sources': 'Проверка утверждений по источникам',
    'Source Verifier': 'Source Verifier',
    'Source Verifier installed — click the ':
        'Source Verifier установлен — откройте вкладку ',
    ' tab to get started.': ', чтобы начать.',

    // Source display
    '✓ PDF content extracted{pageInfo}': '✓ Текст PDF извлечён{pageInfo}',
    ' (page {page} of {total})': ' (страница {page} из {total})',
    ' ({pages} pages)': ' ({pages} стр.)',
    '✓ Content fetched successfully': '✓ Содержимое успешно получено',
    'Content will be fetched by AI during verification.':
        'Содержимое будет получено ИИ во время проверки.',
    '⚠ The source is long and can only be checked partially.':
        '⚠ Источник большой и может быть проверен только частично.',
    'Source URL:': 'URL источника:',
    'No URL found. Please paste the source text below:':
        'URL не найден. Вставьте текст источника ниже:',
    'Manual Source Text:': 'Текст источника (введён вручную):',
    'No source loaded.': 'Источник не загружен.',
    'Click "Verify Claim" to verify the selected claim against the source.':
        'Нажмите «Проверить утверждение», чтобы проверить выбранное утверждение по источнику.',
    'Part of a group of {count} citations: {numbers}':
        'Часть группы из {count} сносок: {numbers}',

    // Verdicts (full, shown for a single verification)
    'SUPPORTED': 'ПОДТВЕРЖДЕНО',
    'PARTIALLY SUPPORTED': 'ЧАСТИЧНО ПОДТВЕРЖДЕНО',
    'NOT SUPPORTED': 'НЕ ПОДТВЕРЖДЕНО',
    'SOURCE UNAVAILABLE': 'ИСТОЧНИК НЕДОСТУПЕН',
    'ERROR': 'ОШИБКА',
    // Verdicts (short, shown on report cards/chips)
    'Supported': 'Подтверждено',
    'Partial': 'Частично',
    'Not Supported': 'Не подтверждено',
    'Unavailable': 'Недоступно',
    // Reason tag on a 'not supported' verdict
    'Contradiction': 'Противоречие',
    'Omission': 'Отсутствие',

    // Report progress
    'Checking citation [{num}]': 'Проверка сноски [{num}]',
    'Fetching source for [{num}]': 'Получение источника для [{num}]',
    'Verifying citation [{num}]': 'Анализ сноски [{num}]',
    'Rate limited, retrying in {secs}s...':
        'Превышен лимит запросов, повтор через {secs} с…',
    'Checking combined sources {token}': 'Проверка объединённых источников {token}',
    'Cancelled after {done} of {total} citations': 'Отменено после проверки {done} из {total} сносок',
    'Cancelled after {done} of {total} citation': 'Отменено после проверки {done} из {total} сноски',
    ' · ~{duration} remaining': ' · осталось ~{duration}',
    '{s}s': '{s} с',
    '{m}m {s}s': '{m} мин {s} с',

    // Report summary
    'supported': 'подтверждено',
    'partial': 'частично',
    'not supported': 'не подтверждено',
    'unavailable': 'недоступно',
    'errors': 'ошибки',
    'skipped': 'пропущено',
    'Skipped': 'Пропущено',
    'Show {label} citations': 'Показать сноски «{label}»',
    'Hide {label} citations': 'Скрыть сноски «{label}»',
    '{count} citations checked': 'Проверено сносок: {count}',
    '{count} citation checked': 'Проверена {count} сноска',
    '{citations} citations across {claims} claims':
        '{citations} сносок в {claims} утверждениях',
    '{citations} citations across {claims} claim':
        '{citations} сносок в {claims} утверждении',
    ' · {input} input + {output} output tokens':
        ' · {input} токенов на входе + {output} на выходе',
    'Revision: ': 'Версия: ',

    // Report cards / groups
    '⚠ Source is long, only partially checked.':
        '⚠ Источник большой, проверен только частично.',
    '⚠ Combined sources are long, only partially checked.':
        '⚠ Объединённые источники большие, проверены только частично.',
    'Checking combined sources…': 'Проверка объединённых источников…',
    'All citations are hidden by the current filters. Click a filter above to show them.':
        'Все сноски скрыты текущими фильтрами. Нажмите на один из фильтров выше, чтобы показать их.',

    // Notifications / dialogs
    'Report copied to clipboard!': 'Отчёт скопирован в буфер обмена!',
    'No citations found on this page.': 'На этой странице сноски не найдены.',
    'Are you sure you want to remove the stored API key?':
        'Удалить сохранённый ключ API?',
    'Enter your {name} API Key...': 'Введите ключ API {name}…',
    'Set {name} API Key': 'Указать ключ API {name}',
    'Enter your {name} API Key to enable source verification:':
        'Введите ключ API {name}, чтобы включить проверку источников:',
    'Estimated time: ~{minutes} minutes.\n\nContinue?':
        'Примерное время: ~{minutes} мин.\n\nПродолжить?',
    'Estimated time: ~{minutes} minute.\n\nContinue?':
        'Примерное время: ~{minutes} мин.\n\nПродолжить?',

    // Generated result comments
    'No URL found in reference': 'В сноске не найден URL',
    'None of the grouped sources could be retrieved.':
        'Ни один из источников группы не удалось получить.',
    'Could not fetch source content': 'Не удалось получить содержимое источника',

    // Exported reports (wikitext + plain text)
    'Citation verification report': 'Отчёт о проверке сносок',
    'This is an experimental check of the article sources by [[User:Alaexis/AI_Source_Verification|Source Verifier]]. Treat it with caution, be aware of its [[User:Alaexis/AI_Source_Verification#Limitations|limitations]] and feel free to leave feedback at [[User_talk:Alaexis/AI_Source_Verification|the talk page]].':
        'Это экспериментальная проверка источников статьи инструментом [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]]. Относитесь к результатам с осторожностью, учитывайте его [[:en:User:Alaexis/AI_Source_Verification#Limitations|ограничения]] и не стесняйтесь оставлять отзывы на [[:en:User_talk:Alaexis/AI_Source_Verification|странице обсуждения]].',
    'Revision checked: ': 'Проверенная версия: ',
    '! # !! Claim !! Verdict !! Source !! Quote !! Comments':
        '! # !! Утверждение !! Вердикт !! Источник !! Цитата !! Комментарии',
    '{{tick}} Supported': '{{tick}} Подтверждено',
    '{{bang}} Partially supported': '{{bang}} Частично подтверждено',
    '{{cross}} Not supported': '{{cross}} Не подтверждено',
    '{{hmmm}} Source unavailable': '{{hmmm}} Источник недоступен',
    "''(Combined sources are long, only partially checked.)''":
        "''(Объединённые источники большие, проверены только частично.)''",
    "''(Source is long, only partially checked.)''":
        "''(Источник большой, проверен только частично.)''",
    '(combined)': '(объединено)',
    // Link text for the source column of the wikitext table: [url source]
    'source': 'источник',
    "'''Summary:''' {supported} supported, {partial} partially supported, {notSupported} not supported, {unavailable} source unavailable out of {claims}.":
        "'''Итог:''' подтверждено — {supported}, частично подтверждено — {partial}, не подтверждено — {notSupported}, источник недоступен — {unavailable} из {claims}.",
    'Not checked: {count} (claim too short, or the check failed).': 'Не проверено: {count} (утверждение слишком короткое или проверка не удалась).',
    '{count} citations': '{count} сносок',
    '{count} citation': '{count} сноска',
    '{claims} claims ({citations} citations)': '{claims} утверждений ({citations} сносок)',
    '{claims} claim ({citations} citations)': '{claims} утверждение ({citations} сносок)',
    'a PublicAI-hosted open-source LLM': 'LLM с открытым исходным кодом на базе PublicAI',
    'a HuggingFace-hosted open-source LLM ({model})':
        'LLM с открытым исходным кодом на базе HuggingFace ({model})',
    'a Wikimedia Lift Wing-hosted open-source LLM ({model})':
        'LLM с открытым исходным кодом на базе Wikimedia Lift Wing ({model})',
    'Generated by [[User:Alaexis/AI_Source_Verification|Source Verifier]] {version} using {model} on ~~~~~.':
        'Сформировано [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]] {version} с использованием {model}, ~~~~~.',
    ' Tokens used: {input} input, {output} output.':
        ' Использовано токенов: {input} на входе, {output} на выходе.',
    'Citation Verification Report: {title}': 'Отчёт о проверке сносок: {title}',
    'Provider: {name}': 'Провайдер: {name}',
    'Revision: {rev}': 'Версия: {rev}',
    'Claim: {text}': 'Утверждение: {text}',
    'Sources: {urls}': 'Источники: {urls}',
    'Source: {url}': 'Источник: {url}',
    'Quote: "{text}"': 'Цитата: «{text}»',
    'Comments: {text}': 'Комментарии: {text}',
    'From the source': 'Из источника',
    'Note: Combined sources are long, only partially checked.':
        'Примечание: объединённые источники большие, проверены только частично.',
    'Note: Source is long, only partially checked.':
        'Примечание: источник большой, проверен только частично.',
    'Tokens used: {input} input, {output} output':
        'Использовано токенов: {input} на входе, {output} на выходе',
    // Sidebar chrome and the state-driven panel
    'Settings': 'Настройки',
    'Done': 'Готово',
    'Open settings': 'Открыть настройки',
    'Upload PDF': 'Загрузить PDF',
    'or paste the text below': 'или вставьте текст ниже',
    'Click any citation number in the article to check whether its source actually supports the claim.':
        'Нажмите на любой номер сноски в статье, чтобы проверить, действительно ли источник подтверждает утверждение.',
    'Ready · free, no setup needed': 'Готово к работе · бесплатно, настройка не требуется',
    'Ready · using your API key': 'Готово к работе · используется ваш ключ API',
    'Add an API key in settings to start':
        'Добавьте ключ API в настройках, чтобы начать',
    'Checking citations…': 'Проверка сносок…',
    'Model: {model}': 'Модель: {model}',
    // Verdict framing: the assessment is attributed, and each verdict says
    // what the editor should do next.
    'AI assessment': 'Оценка ИИ',
    'Read the source before changing the article — this is a machine reading, not a fact.':
        'Прочитайте источник, прежде чем изменять статью — это оценка ИИ, а не факт.',
    'Spot-check the source yourself — this is a machine reading, not a fact.':
        'Проверьте источник самостоятельно — это оценка ИИ, а не факт.',
    'The tool could not read this source. Try pasting the text or uploading a PDF.':
        'Приложению не удалось прочитать этот источник. Попробуйте вставить текст или загрузить PDF.',
    'How accurate is this?': 'Насколько это точно?',
    'Measured against 186 human-labelled citations, a "not supported" flag was confirmed by a reviewer roughly two thirds of the time. Treat every verdict as a reason to read the source, not as a conclusion.':
        'На выборке из 186 сносок, размеченных вручную, пометка «не подтверждено» подтверждалась рецензентом примерно в двух третях случаев. Рассматривайте любой вердикт как повод прочитать источник, а не как окончательный вывод.',

    // Status strip
    'Could not extract claim text': 'Не удалось извлечь текст утверждения',
    'Skipped (claim too short to check)': 'Пропущено (утверждение слишком короткое для проверки)',
    'Skipped: the text before this citation ("{claim}") is too short to check as a claim.': 'Пропущено: текст перед этой сноской («{claim}») слишком короткий, чтобы проверить его как утверждение.',
    'The text before this citation is too short to check as a claim.': 'Текст перед этой сноской слишком короткий, чтобы проверить его как утверждение.',
    'No URL found in reference. Please paste the source text below.':
        'В сноске не найден URL. Вставьте текст источника ниже.',
    'Google Books sources cannot be fetched. Please paste the source text below.':
        'Источники Google Books получить нельзя. Вставьте текст источника ниже.',
    'Fetching source content...': 'Получение содержимого источника…',
    'Could not fetch source{status}{reason}. Please paste the source text below.':
        'Не удалось получить источник{status}{reason}. Вставьте текст источника ниже.',
    'Source fetched. Ready to verify.': 'Источник получен. Готово к проверке.',
    'Ready to verify claim against source': 'Готово к проверке утверждения по источнику',
    'Error: {message}': 'Ошибка: {message}',
    'Please enter some source text': 'Введите текст источника',
    'Source text loaded (trimmed to {count} characters). Ready to verify.':
        'Текст источника загружен (обрезан до {count} символов). Готово к проверке.',
    'Source text loaded. Ready to verify.': 'Текст источника загружен. Готово к проверке.',
    'Cancelled': 'Отменено',
    'Please choose a PDF file.': 'Выберите файл PDF.',
    'Reading {name}…': 'Чтение {name}…',
    'This PDF has no selectable text (it looks scanned). Please paste the relevant passage instead.':
        'В этом PDF нет выделяемого текста (похоже, это скан). Вставьте нужный фрагмент вручную.',
    'Loaded text from {name}. Ready to verify.': 'Текст загружен из {name}. Готово к проверке.',
    'Could not read that PDF: {message}. Try pasting the text instead.':
        'Не удалось прочитать этот PDF: {message}. Попробуйте вставить текст вручную.',
    'Switched to {name}': 'Выполнено переключение на {name}',
    'Paste replacement source text below, then click Load Text.':
        'Вставьте новый текст источника ниже, затем нажмите «Загрузить текст».',
    'This provider does not require an API key.': 'Этот провайдер не требует ключа API.',
    'API key set successfully!': 'Ключ API успешно сохранён!',
    'This provider does not use a stored API key.': 'Этот провайдер не использует сохранённый ключ API.',
    'API key removed successfully!': 'Ключ API успешно удалён!',
    'Missing API key (for this provider), claim, or source content':
        'Отсутствует ключ API (для этого провайдера), утверждение или содержимое источника',
    'Verifying claim against source...': 'Проверка утверждения по источнику…',
    'Verification complete!': 'Проверка завершена!',

    // Pre-filled wiki edit summary
    'source does not support claim (checked with [[User:Alaexis/AI_Source_Verification|Source Verifier]])':
        'источник не подтверждает утверждение (проверено с помощью [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]])',
    // Saved reports (core/saved-reports.js): the main view's list
    'Previous reports': 'Предыдущие отчёты',
    'Saved in this browser only. Nothing is stored on the wiki.': 'Хранятся только в этом браузере. В вики ничего не сохраняется.',
    '{time} · this revision': '{time} · эта версия',
    '{time} · revision {rev}': '{time} · версия {rev}',
    '{count} citation checked, {flagged} flagged': 'Проверено сносок: {count}, отмечено: {flagged}',
    '{count} citations checked, {flagged} flagged': 'Проверено сносок: {count}, отмечено: {flagged}',
    '{done} of {total} citations checked, {flagged} flagged': 'Проверено сносок: {done} из {total}, отмечено: {flagged}',
    'Interrupted': 'Прервано',
    'In progress in another tab': 'Выполняется в другой вкладке',
    'Interrupted after {done} of {total} citation': 'Прервано после проверки {done} из {total} сноски',
    'Interrupted after {done} of {total} citations': 'Прервано после проверки {done} из {total} сносок',
    'This report could not be saved in the browser.': 'Не удалось сохранить этот отчёт в браузере.',
};

// Hebrew. Right-to-left: RTL_LANGS below flips the sidebar's text
// direction, and detectDockSide() moves the panel to the left edge on an
// RTL page. Register follows he.wikipedia's interface, which avoids
// Hebrew's gendered second person (לחץ / לחצי) entirely:
//   - action labels (buttons, links, menu items) are verbal nouns:
//     "שמירה", "ביטול", "העלאת PDF";
//   - running prose uses impersonal "יש ל…" / "אפשר ל…" + infinitive.
// Terms: citation = הערת שוליים, claim = טענה (feminine, so verdicts agree:
// נתמכת / לא נתמכת), verdict = קביעה, section = פסקה, article = ערך,
// token = טוקן. The wikitext report
// uses plain glyphs rather than {{tick}}-style templates, which are not
// known to exist on he.wikipedia.
const HE_MESSAGES = {
    // Sidebar structure
    'Selected Claim': 'הטענה שנבחרה',
    'Click on a reference number [1] next to a claim to verify it against its source.':
        'יש ללחוץ על מספר הערת שוליים [1] שליד טענה כדי לבדוק אותה מול המקור שלה.',
    'Source Content': 'תוכן המקור',
    'No source loaded yet.': 'עדיין לא נטען מקור.',
    'Verification Result': 'תוצאת הבדיקה',

    // Buttons and inputs
    'Close': 'סגירה',
    'Set API Key': 'הגדרת מפתח API',
    'Verify Claim': 'בדיקת הטענה',
    'Verifying...': 'מתבצעת בדיקה…',
    'Change Key': 'החלפת מפתח',
    'Remove API Key': 'הסרת מפתח API',
    'Paste the source text here...': 'יש להדביק כאן את טקסט המקור…',
    'Load Text': 'טעינת הטקסט',
    'Cancel': 'ביטול',
    'Paste source text manually': 'הדבקת טקסט המקור ידנית',
    'Replace the fetched source content with text you paste in (e.g., the full article from The Wikipedia Library)':
        'החלפת תוכן המקור שאוחזר בטקסט מודבק (למשל, המאמר המלא מספריית ויקיפדיה)',
    'Verify All Citations': 'בדיקת כל הערות השוליים',
    'Stop': 'עצירה',
    'Back to Report': 'חזרה לדוח',
    'Save': 'שמירה',
    'Give feedback': 'שליחת משוב',

    // Feedback controls
    'Was this right?': 'האם זה נכון?',
    'Yes': 'כן',
    'No': 'לא',
    'This verdict looks right': 'הקביעה נראית נכונה',
    'This verdict looks wrong': 'הקביעה נראית שגויה',
    'What should it have been?': 'מה הייתה צריכה להיות הקביעה?',
    'Thanks — recorded.': 'תודה — נרשם.',
    'Could not record that, sorry.': 'מצטערים, לא ניתן היה לרשום זאת.',
    'Comment': 'הערה',
    'Edit Section': 'עריכת הפסקה',

    // Provider info
    '✓ Using your {name} API key': '✓ נעשה שימוש במפתח ה־API האישי עבור {name}',
    '✓ Free to use. Optional: ': '✓ שימוש חינם. אפשרות נוספת: ',
    'add your {name} API key': 'הוספת מפתח API אישי עבור {name}',
    '✓ Free to use': '✓ שימוש חינם',
    'API key configured for {name}': 'מוגדר מפתח API עבור {name}',
    'API key required for {name}': 'נדרש מפתח API עבור {name}',
    'Version {version}': 'גרסה {version}',
    'Changes and older versions': 'שינויים וגרסאות קודמות',
    'Results are logged for research. Your username is not recorded.':
        'התוצאות נשמרות לצורכי מחקר. שם המשתמש אינו נרשם.',
    'Claim scope': 'היקף הטענה',
    'Full claim': 'עד הערת השוליים הקודמת או תחילת הפסקה',
    'Last sentence only': 'המשפט האחרון בלבד',
    '"Last sentence only" avoids flagging a multi-sentence claim as unsupported just because an earlier sentence lacks a citation.':
        '"המשפט האחרון בלבד" מונע סימון של טענה בת כמה משפטים כלא נתמכת רק משום שלאחד המשפטים הקודמים אין הערת שוליים.',
    'Rank problems by severity': 'דירוג בעיות לפי חומרה',
    // Lead check (core/lead-check.js)
    'Verify All also checks each sentence of the lead against the rest of the article, since a lead statement may be sourced in the body instead. A lead citation found to support only part of its claim is then set aside rather than counted as a problem. A few extra model calls per article.':
        '״בדיקת כל הערות השוליים״ בודקת גם כל משפט בפתיח מול שאר הערך, כי טענה בפתיח יכולה להיות מגובה במקורות בגוף הערך. הערת שוליים בפתיח שתומכת רק בחלק מהטענה מוצגת אז בנפרד ואינה נספרת כבעיה. כמה קריאות נוספות למודל לכל ערך.',
    'Check the lead against the body':
        'השוואת הפתיח לגוף הערך',
    'This citation is in the lead, where a statement can be supported by the article body instead of its own citation. This verdict may only mean the source backs part of the sentence. Verify All Citations also checks the lead against the body.':
        'הערת השוליים הזו נמצאת בפתיח, שבו טענה יכולה להיות מגובה בגוף הערך במקום בהערת שוליים משלה. ייתכן שהקביעה הזו אומרת רק שהמקור תומך בחלק מהמשפט. ״בדיקת כל הערות השוליים״ משווה גם את הפתיח לגוף הערך.',
    'Set aside: lead':
        'הוצג בנפרד: פתיח',
    'In the lead, a statement can be supported by the article body instead of its own citation, so a lead citation that backs only part of its claim, or none of it, is not counted as a problem. The lead check above covers what the body says. These are worth a look when the claim is contentious.':
        'בפתיח, טענה יכולה להיות מגובה בגוף הערך במקום בהערת שוליים משלה, ולכן הערת שוליים בפתיח שתומכת רק בחלק מהטענה, או באף חלק ממנה, אינה נספרת כבעיה. ההשוואה שלמעלה מכסה את מה שנאמר בגוף הערך. כדאי לעבור עליהן כשהטענה שנויה במחלוקת.',
    '{covered} of {total} lead sentences are covered in the body.':
        '{covered} מתוך {total} משפטי הפתיח מכוסים בגוף הערך.',
    'The body is long, so only the sections closest to the lead were sent. A sentence reported as not covered may be in a section that was left out.':
        'גוף הערך ארוך, ולכן נשלחו רק הפרקים הקרובים ביותר לפתיח. משפט שסומן כלא מופיע בגוף הערך עשוי להופיע בפרק שהושמט.',
    'Covered in the body ({count})':
        'מכוסים בגוף הערך ({count})',
    'Lead vs body':
        'הפתיח מול גוף הערך',
    'Contradicts the body':
        'סותר את גוף הערך',
    'Not covered in the body':
        'לא מופיע בגוף הערך',
    'From the body':
        'מגוף הערך',
    'Section: {section}':
        'פרק: {section}',
    'Checking the lead against the body':
        'השוואת הפתיח לגוף הערך',
    '! Lead sentence !! Finding !! Quote from the body !! Comments':
        '! משפט בפתיח !! ממצא !! ציטוט מגוף הערך !! הערות',
    'Lead sentence: {text}':
        'משפט בפתיח: {text}',
    'This article has no body to check the lead against.':
        'אין בערך הזה גוף שאפשר להשוות אליו את הפתיח.',
    '{count} lead citation set aside':
        '{count} הערת שוליים בפתיח הוצגה בנפרד',
    '{count} lead citations set aside':
        '{count} הערות שוליים בפתיח הוצגו בנפרד',
    'Citations':
        'הערות שוליים',
    'Details':
        'פרטים',
    'Edit section':
        'עריכת הפסקה',
    'Back':
        'חזרה',
    'Copy report':
        'העתקת הדוח',
    'Wikitext':
        'קוד ויקי',
    'Plain text':
        'טקסט פשוט',
    '{count} hidden by filter':
        '{count} מוסתרות על ידי המסנן',
    'runs after the citations':
        'אחרי הערות השוליים',
    'checking, {done} of {total}':
        'בבדיקה, {done} מתוך {total}',
    '{covered} of {total} sentences covered':
        '{covered} מתוך {total} משפטים מכוסים',
    'not checked (stopped)':
        'לא נבדק (הופסק)',
    '{count} lead sentence could not be checked.':
        'לא ניתן היה לבדוק {count} משפט בפתיח.',
    '{count} lead sentences could not be checked.':
        'לא ניתן היה לבדוק {count} משפטים בפתיח.',
    '{count} lead citation was set aside: its source backs only part of its claim, which in the lead the body may cover.':
        '{count} הערת שוליים בפתיח הוצגה בנפרד: המקור שלה תומך רק בחלק מהטענה, ובפתיח את השאר יכול לכסות גוף הערך.',
    '{count} lead citations were set aside: their sources back only part of their claims, which in the lead the body may cover.':
        '{count} הערות שוליים בפתיח הוצגו בנפרד: המקורות שלהן תומכים רק בחלק מהטענות, ובפתיח את השאר יכול לכסות גוף הערך.',
    // Uncited-text check (core/uncited-check.js)
    'Check uncited text against general knowledge':
        'בדיקת טקסט ללא מקור מול ידע כללי',
    'With a free provider this check runs on {model}; with a provider that uses an API key of its own, on that provider\'s model.':
        'עם ספק חינמי הבדיקה הזו משתמשת ב־{model}, ועם ספק שעובד עם מפתח API משלו, במודל של אותו ספק.',
    'Verify All also checks the sentences that have no citation against the model\'s general knowledge, and lists up to three that look wrong, so a source can be found for them. The model can be wrong about a correct sentence, so this is a prompt to look, not a finding. A few extra model calls per article.':
        '״בדיקת כל הערות השוליים״ בודקת גם משפטים ללא הערת שוליים מול הידע הכללי של המודל, ומציגה עד שלושה שנראים שגויים, כדי שאפשר יהיה למצוא להם מקור. המודל עלול לטעות גם במשפט נכון, ולכן זו הזמנה לבדוק ולא ממצא. כמה קריאות נוספות למודל לכל ערך.',
    'Uncited text':
        'טקסט ללא מקור',
    '{count} of {total} sentences may be wrong':
        '{count} מתוך {total} משפטים עלולים להיות שגויים',
    'nothing found in {total} sentences':
        'לא נמצא דבר ב־{total} משפטים',
    'no uncited sentences to check':
        'אין משפטים ללא מקור לבדיקה',
    'could not read the article text':
        'לא ניתן היה לקרוא את טקסט הערך',
    'nothing found in {checked} of {total} sentences':
        'לא נמצא דבר ב־{checked} מתוך {total} משפטים',
    'Checked with {model}, against its general knowledge rather than a source. A finding is a reason to look for a source before changing anything.':
        'נבדק באמצעות {model}, מול הידע הכללי שלו ולא מול מקור. ממצא הוא סיבה לחפש מקור לפני שמשנים משהו.',
    'Only the first {count} of {total} sentences with no citation were checked.':
        'נבדקו רק {count} הראשונים מתוך {total} המשפטים ללא מקור.',
    'Stopped after {done} of {total} sentences.':
        'נעצר אחרי {done} מתוך {total} משפטים.',
    '{count} sentence with no citation could not be checked.':
        'לא ניתן היה לבדוק {count} משפט ללא מקור.',
    '{count} sentences with no citation could not be checked.':
        'לא ניתן היה לבדוק {count} משפטים ללא מקור.',
    'Doubted: “{text}”':
        'מוטל בספק: ״{text}״',
    'No citation, may be wrong':
        'ללא מקור, ייתכן ששגוי',
    'Run only this check on this article':
        'הרצת הבדיקה הזו בלבד על הערך',
    'A check is already running.':
        'כבר מתבצעת בדיקה.',
    'Paragraphs read: {paragraphs}; sentences: {sentences} ({cited} with a citation, {uncited} without).':
        'פסקאות שנקראו: {paragraphs}; משפטים: {sentences} ({cited} עם הערת שוליים, {uncited} בלי).',
    'Left out: {short} too short, {leadIns} introducing a list or quotation.':
        'הושמטו: {short} קצרים מדי, {leadIns} שמציגים רשימה או ציטוט.',
    'Model calls: {calls} ({failed} failed); sentences flagged: {flagged}, shown: {shown}.':
        'קריאות למודל: {calls} ({failed} נכשלו); משפטים שסומנו: {flagged}, מוצגים: {shown}.',
    'Sentences checked ({count})':
        'משפטים שנבדקו ({count})',
    'Checking uncited text':
        'בדיקת טקסט ללא מקור',
    'Check flagged citations against general knowledge':
        'בדיקת הערות שוליים שסומנו מול ידע כללי',
    'Verify All also asks the model, without showing it the source, whether it has a reason to believe each flagged claim is wrong. Those it doubts get a small "?", with its reason in the details, and come first among equally serious problems under "Most serious first". The others are left as they are: not being doubted does not make a claim true. A few extra model calls per article.':
        '"בדיקת כל הערות השוליים" שואלת גם את המודל, בלי להראות לו את המקור, אם יש לו סיבה לחשוב שכל טענה שסומנה שגויה. טענות שהוא מטיל בהן ספק מקבלות סימן "?" קטן, עם הנימוק שלו בפרטים, ומוצגות ראשונות מבין הבעיות באותה חומרה בסדר "החמורות ביותר תחילה". השאר נשארות כפי שהן: העובדה שהמודל אינו מטיל ספק בטענה אינה הופכת אותה לנכונה. כמה קריאות נוספות למודל לכל ערך.',
    'Checking flagged claims against general knowledge':
        'בדיקת טענות שסומנו מול ידע כללי',
    'Without reading the source, the model believes: {comment}':
        'בלי לקרוא את המקור, המודל סבור: {comment}',
    'Without reading the source, the model doubts this claim':
        'בלי לקרוא את המקור, המודל מטיל ספק בטענה הזו',
    'Runs one more check on each flagged citation to tell a contradicted key fact from a missing minor detail. Costs one extra model call per flagged citation.':
        'בדיקה נוספת לכל הערת שוליים שסומנה, כדי להבחין בין עובדה מרכזית שהמקור סותר לבין פרט שולי שאינו מופיע בו. כרוכה בקריאה נוספת למודל לכל הערה כזו.',
    'Checking severity…': 'בדיקת חומרה…',
    'Checking severity of [{num}]': 'בדיקת חומרה של [{num}]',
    'Severity': 'חומרה',
    'Key fact contradicted': 'המקור סותר עובדה מרכזית',
    'Detail contradicted': 'המקור סותר פרט שולי',
    'Key fact not in source': 'עובדה מרכזית לא מופיעה במקור',
    'Only a minor detail missing': 'חסר רק פרט שולי',
    'Unclear: source only partly read': 'לא ברור: המקור נקרא רק בחלקו',
    'Unclear: not every cited source was read': 'לא ברור: לא כל המקורות שצוטטו נקראו',
    'Second check found it supported': 'הבדיקה השנייה מצאה שהטענה נתמכת',
    'Not ranked': 'לא דורג',
    'Contradicted': 'המקור סותר',
    'Not in source': 'לא מופיע במקור',
    '(minor)': '(שולי)',
    'Order': 'סדר',
    'Article order': 'לפי סדר הערך',
    'Most serious first': 'החמורות ביותר תחילה',

    // Verifier tab + first-run notification
    'Verify': 'בדיקה',
    'Verify claims against sources': 'בדיקת טענות מול מקורות',
    'Source Verifier': 'Source Verifier',
    'Source Verifier installed — click the ':
        'Source Verifier הותקן — יש ללחוץ על הלשונית ',
    ' tab to get started.': ' כדי להתחיל.',

    // Source display
    '✓ PDF content extracted{pageInfo}': '✓ תוכן ה־PDF חולץ{pageInfo}',
    ' (page {page} of {total})': ' (עמוד {page} מתוך {total})',
    ' ({pages} pages)': ' ({pages} עמודים)',
    '✓ Content fetched successfully': '✓ התוכן אוחזר בהצלחה',
    'Content will be fetched by AI during verification.':
        'התוכן יאוחזר על ידי הבינה המלאכותית במהלך הבדיקה.',
    '⚠ The source is long and can only be checked partially.':
        '⚠ המקור ארוך וניתן לבדוק אותו באופן חלקי בלבד.',
    'Source URL:': 'כתובת המקור:',
    'No URL found. Please paste the source text below:':
        'לא נמצאה כתובת URL. יש להדביק את טקסט המקור למטה:',
    'Manual Source Text:': 'טקסט מקור שהוזן ידנית:',
    'No source loaded.': 'לא נטען מקור.',
    'Click "Verify Claim" to verify the selected claim against the source.':
        'יש ללחוץ על "בדיקת הטענה" כדי לבדוק את הטענה שנבחרה מול המקור.',
    'Part of a group of {count} citations: {numbers}':
        'חלק מקבוצה של {count} הערות שוליים: {numbers}',

    // Verdicts (full, shown for a single verification). Hebrew has no
    // letter case, so these match the short forms below.
    'SUPPORTED': 'נתמכת',
    'PARTIALLY SUPPORTED': 'נתמכת חלקית',
    'NOT SUPPORTED': 'לא נתמכת',
    'SOURCE UNAVAILABLE': 'המקור אינו זמין',
    'ERROR': 'שגיאה',
    // Verdicts (short, shown on report cards/chips)
    'Supported': 'נתמכת',
    'Partial': 'חלקית',
    'Not Supported': 'לא נתמכת',
    'Unavailable': 'לא זמין',
    // Reason tag on a 'not supported' verdict
    'Contradiction': 'סתירה',
    'Omission': 'לא מוזכר',

    // Report progress
    'Checking citation [{num}]': 'בדיקת הערת השוליים [{num}]',
    'Fetching source for [{num}]': 'אחזור המקור של [{num}]',
    'Verifying citation [{num}]': 'ניתוח הערת השוליים [{num}]',
    'Rate limited, retrying in {secs}s...':
        'חריגה ממגבלת הבקשות, ניסיון חוזר בעוד {secs} שניות…',
    'Checking combined sources {token}': 'בדיקת מקורות משולבים {token}',
    'Cancelled after {done} of {total} citations': 'בוטל לאחר {done} מתוך {total} הערות שוליים',
    'Cancelled after {done} of {total} citation': 'בוטל לאחר {done} מתוך {total} הערת שוליים',
    ' · ~{duration} remaining': ' · נותרו כ־{duration}',
    '{s}s': '{s} שנ׳',
    '{m}m {s}s': '{m} דק׳ {s} שנ׳',

    // Report summary (count chips: "3 נתמכות")
    'supported': 'נתמכות',
    'partial': 'נתמכות חלקית',
    'not supported': 'לא נתמכות',
    'unavailable': 'לא זמינות',
    'errors': 'שגיאות',
    'skipped': 'דולגו',
    'Skipped': 'דולגה',
    'Show {label} citations': 'הצגת הערות שוליים מסוג "{label}"',
    'Hide {label} citations': 'הסתרת הערות שוליים מסוג "{label}"',
    '{count} citations checked': 'נבדקו {count} הערות שוליים',
    '{count} citation checked': 'נבדקה {count} הערת שוליים',
    '{citations} citations across {claims} claims':
        '{citations} הערות שוליים ב־{claims} טענות',
    '{citations} citations across {claims} claim':
        '{citations} הערות שוליים ב־{claims} טענה',
    ' · {input} input + {output} output tokens':
        ' · {input} טוקני קלט + {output} טוקני פלט',
    'Revision: ': 'גרסה: ',

    // Report cards / groups
    '⚠ Source is long, only partially checked.':
        '⚠ המקור ארוך ונבדק באופן חלקי בלבד.',
    '⚠ Combined sources are long, only partially checked.':
        '⚠ המקורות המשולבים ארוכים ונבדקו באופן חלקי בלבד.',
    'Checking combined sources…': 'בדיקת מקורות משולבים…',
    'All citations are hidden by the current filters. Click a filter above to show them.':
        'כל הערות השוליים מוסתרות על ידי המסננים הנוכחיים. אפשר ללחוץ על אחד המסננים שלמעלה כדי להציג אותן.',

    // Notifications / dialogs
    'Report copied to clipboard!': 'הדוח הועתק ללוח!',
    'No citations found on this page.': 'לא נמצאו הערות שוליים בדף זה.',
    'Are you sure you want to remove the stored API key?':
        'להסיר את מפתח ה־API השמור?',
    'Enter your {name} API Key...': 'מפתח API של {name}…',
    'Set {name} API Key': 'הגדרת מפתח API של {name}',
    'Enter your {name} API Key to enable source verification:':
        'יש להזין מפתח API של {name} כדי להפעיל את בדיקת המקורות:',
    'Estimated time: ~{minutes} minutes.\n\nContinue?':
        'זמן משוער: כ־{minutes} דקות.\n\nלהמשיך?',
    'Estimated time: ~{minutes} minute.\n\nContinue?':
        'זמן משוער: כ־{minutes} דקה.\n\nלהמשיך?',

    // Generated result comments
    'No URL found in reference': 'לא נמצאה כתובת URL בהערת השוליים',
    'None of the grouped sources could be retrieved.':
        'לא ניתן היה לאחזר אף אחד מהמקורות שבקבוצה.',
    'Could not fetch source content': 'לא ניתן היה לאחזר את תוכן המקור',

    // Exported reports (wikitext + plain text)
    'Citation verification report': 'דוח בדיקת הערות שוליים',
    'This is an experimental check of the article sources by [[User:Alaexis/AI_Source_Verification|Source Verifier]]. Treat it with caution, be aware of its [[User:Alaexis/AI_Source_Verification#Limitations|limitations]] and feel free to leave feedback at [[User_talk:Alaexis/AI_Source_Verification|the talk page]].':
        'זוהי בדיקה ניסיונית של מקורות הערך באמצעות [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]]. יש להתייחס אליה בזהירות ולהביא בחשבון את [[:en:User:Alaexis/AI_Source_Verification#Limitations|מגבלותיה]]. משוב יתקבל בברכה ב[[:en:User_talk:Alaexis/AI_Source_Verification|דף השיחה]].',
    'Revision checked: ': 'הגרסה שנבדקה: ',
    '! # !! Claim !! Verdict !! Source !! Quote !! Comments':
        '! # !! טענה !! קביעה !! מקור !! ציטוט !! הערות',
    '{{tick}} Supported': '✓ נתמכת',
    '{{bang}} Partially supported': '⚠ נתמכת חלקית',
    '{{cross}} Not supported': '✗ לא נתמכת',
    '{{hmmm}} Source unavailable': '? המקור אינו זמין',
    "''(Combined sources are long, only partially checked.)''":
        "''(המקורות המשולבים ארוכים ונבדקו באופן חלקי בלבד.)''",
    "''(Source is long, only partially checked.)''":
        "''(המקור ארוך ונבדק באופן חלקי בלבד.)''",
    '(combined)': '(משולב)',
    // Link text for the source column of the wikitext table: [url source]
    'source': 'מקור',
    "'''Summary:''' {supported} supported, {partial} partially supported, {notSupported} not supported, {unavailable} source unavailable out of {claims}.":
        "'''סיכום:''' נתמכות – {supported}, נתמכות חלקית – {partial}, לא נתמכות – {notSupported}, המקור אינו זמין – {unavailable}, מתוך {claims}.",
    'Not checked: {count} (claim too short, or the check failed).': 'לא נבדקו: {count} (הטענה קצרה מדי, או שהבדיקה נכשלה).',
    '{count} citations': '{count} הערות שוליים',
    '{count} citation': '{count} הערת שוליים',
    '{claims} claims ({citations} citations)': '{claims} טענות ({citations} הערות שוליים)',
    '{claims} claim ({citations} citations)': '{claims} טענה ({citations} הערות שוליים)',
    'a PublicAI-hosted open-source LLM': 'מודל שפה גדול בקוד פתוח המתארח ב־PublicAI',
    'a HuggingFace-hosted open-source LLM ({model})':
        'מודל שפה גדול בקוד פתוח המתארח ב־HuggingFace ({model})',
    'a Wikimedia Lift Wing-hosted open-source LLM ({model})':
        'מודל שפה גדול בקוד פתוח המתארח ב־Wikimedia Lift Wing ({model})',
    'Generated by [[User:Alaexis/AI_Source_Verification|Source Verifier]] {version} using {model} on ~~~~~.':
        'נוצר על ידי [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]] {version} באמצעות {model}, ~~~~~.',
    ' Tokens used: {input} input, {output} output.':
        ' טוקנים שנוצלו: {input} קלט, {output} פלט.',
    'Citation Verification Report: {title}': 'דוח בדיקת הערות שוליים: {title}',
    'Provider: {name}': 'ספק: {name}',
    'Revision: {rev}': 'גרסה: {rev}',
    'Claim: {text}': 'טענה: {text}',
    'Sources: {urls}': 'מקורות: {urls}',
    'Source: {url}': 'מקור: {url}',
    'Quote: "{text}"': 'ציטוט: "{text}"',
    'Comments: {text}': 'הערות: {text}',
    'From the source': 'מתוך המקור',
    'Note: Combined sources are long, only partially checked.':
        'הערה: המקורות המשולבים ארוכים ונבדקו באופן חלקי בלבד.',
    'Note: Source is long, only partially checked.':
        'הערה: המקור ארוך ונבדק באופן חלקי בלבד.',
    'Tokens used: {input} input, {output} output':
        'טוקנים שנוצלו: {input} קלט, {output} פלט',
    // Sidebar chrome and the state-driven panel
    'Settings': 'הגדרות',
    'Done': 'סיום',
    'Open settings': 'פתיחת ההגדרות',
    'Upload PDF': 'העלאת PDF',
    'or paste the text below': 'או הדבקת הטקסט למטה',
    'Click any citation number in the article to check whether its source actually supports the claim.':
        'יש ללחוץ על מספר של הערת שוליים כלשהי בערך כדי לבדוק אם המקור שלה אכן תומך בטענה.',
    'Ready · free, no setup needed': 'מוכן · חינם, ללא צורך בהגדרה',
    'Ready · using your API key': 'מוכן · נעשה שימוש במפתח ה־API האישי',
    'Add an API key in settings to start':
        'כדי להתחיל, יש להוסיף מפתח API בהגדרות',
    'Checking citations…': 'בדיקת הערות שוליים…',
    'Model: {model}': 'מודל: {model}',
    // Verdict framing: the assessment is attributed, and each verdict says
    // what the editor should do next.
    'AI assessment': 'הערכת בינה מלאכותית',
    'Read the source before changing the article — this is a machine reading, not a fact.':
        'כדאי לקרוא את המקור לפני שינוי הערך — זוהי קריאה ממוחשבת, לא עובדה.',
    'Spot-check the source yourself — this is a machine reading, not a fact.':
        'כדאי לבדוק את המקור באופן עצמאי — זוהי קריאה ממוחשבת, לא עובדה.',
    'The tool could not read this source. Try pasting the text or uploading a PDF.':
        'הכלי לא הצליח לקרוא את המקור הזה. אפשר לנסות להדביק את הטקסט או להעלות קובץ PDF.',
    'How accurate is this?': 'עד כמה זה מדויק?',
    'Measured against 186 human-labelled citations, a "not supported" flag was confirmed by a reviewer roughly two thirds of the time. Treat every verdict as a reason to read the source, not as a conclusion.':
        'בבדיקה מול 186 הערות שוליים שתויגו בידי אדם, סימון "לא נתמכת" אושר על ידי בודק אנושי בכשני שלישים מהמקרים. יש להתייחס לכל קביעה כסיבה לקרוא את המקור, ולא כמסקנה.',

    // Status strip
    'Could not extract claim text': 'לא ניתן היה לחלץ את טקסט הטענה',
    'Skipped (claim too short to check)': 'דולגה (הטענה קצרה מכדי לבדוק אותה)',
    'Skipped: the text before this citation ("{claim}") is too short to check as a claim.': 'דולגה: הטקסט שלפני הערת שוליים זו ("{claim}") קצר מכדי לבדוק אותו כטענה.',
    'The text before this citation is too short to check as a claim.': 'הטקסט שלפני הערת שוליים זו קצר מכדי לבדוק אותו כטענה.',
    'No URL found in reference. Please paste the source text below.':
        'לא נמצאה כתובת URL בהערת השוליים. יש להדביק את טקסט המקור למטה.',
    'Google Books sources cannot be fetched. Please paste the source text below.':
        'לא ניתן לאחזר מקורות מ־Google Books. יש להדביק את טקסט המקור למטה.',
    'Fetching source content...': 'אחזור תוכן המקור…',
    'Could not fetch source{status}{reason}. Please paste the source text below.':
        'לא ניתן היה לאחזר את המקור{status}{reason}. יש להדביק את טקסט המקור למטה.',
    'Source fetched. Ready to verify.': 'המקור אוחזר. מוכן לבדיקה.',
    'Ready to verify claim against source': 'מוכן לבדיקת הטענה מול המקור',
    'Error: {message}': 'שגיאה: {message}',
    'Please enter some source text': 'יש להזין טקסט מקור',
    'Source text loaded (trimmed to {count} characters). Ready to verify.':
        'טקסט המקור נטען (קוצר ל־{count} תווים). מוכן לבדיקה.',
    'Source text loaded. Ready to verify.': 'טקסט המקור נטען. מוכן לבדיקה.',
    'Cancelled': 'בוטל',
    'Please choose a PDF file.': 'יש לבחור קובץ PDF.',
    'Reading {name}…': 'קריאת {name}…',
    'This PDF has no selectable text (it looks scanned). Please paste the relevant passage instead.':
        'בקובץ PDF זה אין טקסט שניתן לסמן (נראה שהוא סרוק). יש להדביק במקום זאת את הקטע הרלוונטי.',
    'Loaded text from {name}. Ready to verify.': 'הטקסט נטען מ־{name}. מוכן לבדיקה.',
    'Could not read that PDF: {message}. Try pasting the text instead.':
        'לא ניתן היה לקרוא את קובץ ה־PDF: {message}. אפשר לנסות להדביק את הטקסט במקום זאת.',
    'Switched to {name}': 'בוצע מעבר ל־{name}',
    'Paste replacement source text below, then click Load Text.':
        'יש להדביק למטה את טקסט המקור החלופי, ואז ללחוץ על "טעינת הטקסט".',
    'This provider does not require an API key.': 'ספק זה אינו דורש מפתח API.',
    'API key set successfully!': 'מפתח ה־API הוגדר בהצלחה!',
    'This provider does not use a stored API key.': 'ספק זה אינו משתמש במפתח API שמור.',
    'API key removed successfully!': 'מפתח ה־API הוסר בהצלחה!',
    'Missing API key (for this provider), claim, or source content':
        'חסרים מפתח API (לספק זה), טענה או תוכן מקור',
    'Verifying claim against source...': 'בדיקת הטענה מול המקור…',
    'Verification complete!': 'הבדיקה הושלמה!',

    // Pre-filled wiki edit summary
    'source does not support claim (checked with [[User:Alaexis/AI_Source_Verification|Source Verifier]])':
        'המקור אינו תומך בטענה (נבדק באמצעות [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]])',
    // Saved reports (core/saved-reports.js): the main view's list
    'Previous reports': 'דוחות קודמים',
    'Saved in this browser only. Nothing is stored on the wiki.': 'נשמרים בדפדפן הזה בלבד. שום דבר לא נשמר בוויקי.',
    '{time} · this revision': '{time} · הגרסה הזו',
    '{time} · revision {rev}': '{time} · גרסה {rev}',
    '{count} citation checked, {flagged} flagged': 'נבדקה {count} הערת שוליים, סומנו: {flagged}',
    '{count} citations checked, {flagged} flagged': 'נבדקו {count} הערות שוליים, סומנו: {flagged}',
    '{done} of {total} citations checked, {flagged} flagged': 'נבדקו {done} מתוך {total} הערות שוליים, סומנו: {flagged}',
    'Interrupted': 'הופסק',
    'In progress in another tab': 'בתהליך בלשונית אחרת',
    'Interrupted after {done} of {total} citation': 'הופסק לאחר {done} מתוך {total} הערת שוליים',
    'Interrupted after {done} of {total} citations': 'הופסק לאחר {done} מתוך {total} הערות שוליים',
    'This report could not be saved in the browser.': 'לא ניתן היה לשמור את הדוח הזה בדפדפן.',
};

const NL_MESSAGES = {
    // Sidebar structure
    'Selected Claim': 'Geselecteerde bewering',
    'Click on a reference number [1] next to a claim to verify it against its source.':
        'Klik op een referentienummer [1] naast een bewering om deze aan de hand van de bron te controleren.',
    'Source Content': 'Broninhoud',
    'No source loaded yet.': 'Er is nog geen bron geladen.',
    'Verification Result': 'Controleresultaat',

    // Buttons and inputs
    'Close': 'Sluiten',
    'Set API Key': 'API-sleutel instellen',
    'Verify Claim': 'Bewering controleren',
    'Verifying...': 'Bezig met controleren…',
    'Change Key': 'Sleutel wijzigen',
    'Remove API Key': 'API-sleutel verwijderen',
    'Paste the source text here...': 'Plak de brontekst hier…',
    'Load Text': 'Tekst laden',
    'Cancel': 'Annuleren',
    'Paste source text manually': 'Brontekst handmatig plakken',
    'Replace the fetched source content with text you paste in (e.g., the full article from The Wikipedia Library)':
        'Vervang de opgehaalde broninhoud door tekst die je plakt (bijvoorbeeld het volledige artikel uit The Wikipedia Library)',
    'Verify All Citations': 'Alle bronvermeldingen controleren',
    'Stop': 'Stoppen',
    'Back to Report': 'Terug naar het rapport',
    'Save': 'Opslaan',
    'Give feedback': 'Feedback geven',

    // Feedback controls
    'Was this right?': 'Klopt dit?',
    'Yes': 'Ja',
    'No': 'Nee',
    'This verdict looks right': 'Dit oordeel lijkt juist',
    'This verdict looks wrong': 'Dit oordeel lijkt onjuist',
    'What should it have been?': 'Wat had het oordeel moeten zijn?',
    'Thanks — recorded.': 'Bedankt — opgeslagen.',
    'Could not record that, sorry.': 'Sorry, dit kon niet worden opgeslagen.',
    'Comment': 'Opmerking',
    'Edit Section': 'Sectie bewerken',

    // Provider info
    '✓ Using your {name} API key': '✓ Je API-sleutel voor {name} wordt gebruikt',
    '✓ Free to use. Optional: ': '✓ Gratis te gebruiken. Optioneel: ',
    'add your {name} API key': 'voeg je API-sleutel voor {name} toe',
    '✓ Free to use': '✓ Gratis te gebruiken',
    'API key configured for {name}': 'API-sleutel ingesteld voor {name}',
    'API key required for {name}': 'API-sleutel vereist voor {name}',
    'Version {version}': 'Versie {version}',
    'Changes and older versions': 'Wijzigingen en eerdere versies',
    'Results are logged for research. Your username is not recorded.':
        'Resultaten worden opgeslagen voor onderzoek. Je gebruikersnaam wordt niet vastgelegd.',
    'Claim scope': 'Omvang van de bewering',
    'Full claim': 'Volledige bewering',
    'Last sentence only': 'Alleen de laatste zin',
    '"Last sentence only" avoids flagging a multi-sentence claim as unsupported just because an earlier sentence lacks a citation.':
        'Met ‘Alleen de laatste zin’ wordt voorkomen dat een bewering met meerdere zinnen als niet ondersteund wordt aangemerkt alleen omdat een eerdere zin geen bronvermelding heeft.',
    'Rank problems by severity': 'Problemen op ernst rangschikken',
    'Verify All also checks each sentence of the lead against the rest of the article, since a lead statement may be sourced in the body instead. A lead citation found to support only part of its claim is then set aside rather than counted as a problem. A few extra model calls per article.':
        'Bij Alle bronvermeldingen controleren wordt ook elke zin van de inleiding vergeleken met de rest van het artikel, omdat een uitspraak in de inleiding door de hoofdtekst kan worden onderbouwd. Een bronvermelding in de inleiding die slechts een deel van de bewering ondersteunt, wordt dan terzijde gelegd in plaats van als probleem aangemerkt. Dit kost enkele extra modelaanroepen per artikel.',
    'Check the lead against the body': 'Inleiding aan hoofdtekst toetsen',
    'This citation is in the lead, where a statement can be supported by the article body instead of its own citation. This verdict may only mean the source backs part of the sentence. Verify All Citations also checks the lead against the body.':
        'Deze bronvermelding staat in de inleiding, waar een uitspraak ook door de hoofdtekst kan worden onderbouwd in plaats van door de eigen bronvermelding. Dit oordeel kan betekenen dat de bron slechts een deel van de zin ondersteunt. Alle bronvermeldingen controleren toetst de inleiding ook aan de hoofdtekst.',
    'Set aside: lead': 'Terzijde gelegd: inleiding',
    'In the lead, a statement can be supported by the article body instead of its own citation, so a lead citation that backs only part of its claim, or none of it, is not counted as a problem. The lead check above covers what the body says. These are worth a look when the claim is contentious.':
        'In de inleiding kan een uitspraak door de hoofdtekst worden onderbouwd in plaats van door de eigen bronvermelding. Daarom telt een bronvermelding in de inleiding die slechts een deel van de bewering of niets ervan ondersteunt niet als probleem. De controle hierboven laat zien wat de hoofdtekst zegt. Als de bewering betwist is, zijn deze bronvermeldingen het bekijken waard.',
    '{covered} of {total} lead sentences are covered in the body.':
        '{covered} van de {total} zinnen in de inleiding worden door de hoofdtekst gedekt.',
    'The body is long, so only the sections closest to the lead were sent. A sentence reported as not covered may be in a section that was left out.':
        'De hoofdtekst is lang, daarom zijn alleen de secties die het dichtst bij de inleiding staan meegestuurd. Een zin die als niet gedekt wordt aangemerkt, kan in een weggelaten sectie staan.',
    'Covered in the body ({count})': 'Gedekt door de hoofdtekst ({count})',
    'Lead vs body': 'Inleiding versus hoofdtekst',
    'Contradicts the body': 'In tegenspraak met de hoofdtekst',
    'Not covered in the body': 'Niet gedekt door de hoofdtekst',
    'From the body': 'Uit de hoofdtekst',
    'Section: {section}': 'Sectie: {section}',
    'Checking the lead against the body': 'De inleiding aan de hoofdtekst toetsen',
    '! Lead sentence !! Finding !! Quote from the body !! Comments':
        '! Zin uit de inleiding !! Bevinding !! Citaat uit de hoofdtekst !! Opmerkingen',
    'Lead sentence: {text}': 'Zin uit de inleiding: {text}',
    'This article has no body to check the lead against.':
        'Dit artikel heeft geen hoofdtekst waaraan de inleiding kan worden getoetst.',
    '{count} lead citation set aside': '{count} bronvermelding uit de inleiding terzijde gelegd',
    '{count} lead citations set aside': '{count} bronvermeldingen uit de inleiding terzijde gelegd',
    'Citations': 'Bronvermeldingen',
    'Details': 'Details',
    'Edit section': 'Sectie bewerken',
    'Back': 'Terug',
    'Copy report': 'Rapport kopiëren',
    'Wikitext': 'Wikitext',
    'Plain text': 'Platte tekst',
    '{count} hidden by filter': '{count} verborgen door filter',
    'runs after the citations': 'volgt na de bronvermeldingen',
    'checking, {done} of {total}': 'bezig, {done} van {total}',
    '{covered} of {total} sentences covered': '{covered} van de {total} zinnen gedekt',
    'not checked (stopped)': 'niet gecontroleerd (gestopt)',
    '{count} lead sentence could not be checked.':
        '{count} zin uit de inleiding kon niet worden gecontroleerd.',
    '{count} lead sentences could not be checked.':
        '{count} zinnen uit de inleiding konden niet worden gecontroleerd.',
    '{count} lead citation was set aside: its source backs only part of its claim, which in the lead the body may cover.':
        '{count} bronvermelding uit de inleiding is terzijde gelegd: de bron ondersteunt slechts een deel van de bewering, dat in de inleiding mogelijk door de hoofdtekst wordt gedekt.',
    '{count} lead citations were set aside: their sources back only part of their claims, which in the lead the body may cover.':
        '{count} bronvermeldingen uit de inleiding zijn terzijde gelegd: de bronnen ondersteunen slechts een deel van de beweringen, dat in de inleiding mogelijk door de hoofdtekst wordt gedekt.',
    // Uncited-text check (core/uncited-check.js)
    'Check uncited text against general knowledge':
        'Tekst zonder bronvermelding toetsen aan algemene kennis',
    'With a free provider this check runs on {model}; with a provider that uses an API key of its own, on that provider\'s model.':
        'Met een gratis aanbieder gebruikt deze controle {model}; met een aanbieder die een eigen API-sleutel gebruikt, het model van die aanbieder.',
    'Verify All also checks the sentences that have no citation against the model\'s general knowledge, and lists up to three that look wrong, so a source can be found for them. The model can be wrong about a correct sentence, so this is a prompt to look, not a finding. A few extra model calls per article.':
        'Bij Alle bronvermeldingen controleren worden ook de zinnen zonder bronvermelding getoetst aan de algemene kennis van het model, en worden er maximaal drie getoond die onjuist lijken, zodat er een bron voor gezocht kan worden. Het model kan zich vergissen in een juiste zin, dus dit is een aanleiding om te kijken, geen bevinding. Dit kost enkele extra modelaanroepen per artikel.',
    'Uncited text':
        'Tekst zonder bronvermelding',
    '{count} of {total} sentences may be wrong':
        '{count} van de {total} zinnen mogelijk onjuist',
    'nothing found in {total} sentences':
        'niets gevonden in {total} zinnen',
    'no uncited sentences to check':
        'geen zinnen zonder bron om te controleren',
    'could not read the article text':
        'kon de artikeltekst niet lezen',
    'nothing found in {checked} of {total} sentences':
        'niets gevonden in {checked} van de {total} zinnen',
    'Checked with {model}, against its general knowledge rather than a source. A finding is a reason to look for a source before changing anything.':
        'Gecontroleerd met {model}, op basis van algemene kennis en niet van een bron. Een bevinding is een reden om een bron te zoeken voordat je iets wijzigt.',
    'Only the first {count} of {total} sentences with no citation were checked.':
        'Alleen de eerste {count} van de {total} zinnen zonder bronvermelding zijn gecontroleerd.',
    'Stopped after {done} of {total} sentences.':
        'Gestopt na {done} van de {total} zinnen.',
    '{count} sentence with no citation could not be checked.':
        '{count} zin zonder bronvermelding kon niet worden gecontroleerd.',
    '{count} sentences with no citation could not be checked.':
        '{count} zinnen zonder bronvermelding konden niet worden gecontroleerd.',
    'Doubted: “{text}”':
        'In twijfel getrokken: “{text}”',
    'No citation, may be wrong':
        'Zonder bronvermelding, mogelijk onjuist',
    'Run only this check on this article':
        'Alleen deze controle uitvoeren op dit artikel',
    'A check is already running.':
        'Er loopt al een controle.',
    'Paragraphs read: {paragraphs}; sentences: {sentences} ({cited} with a citation, {uncited} without).':
        'Gelezen alinea’s: {paragraphs}; zinnen: {sentences} ({cited} met een bron, {uncited} zonder).',
    'Left out: {short} too short, {leadIns} introducing a list or quotation.':
        'Weggelaten: {short} te kort, {leadIns} die een lijst of citaat inleiden.',
    'Model calls: {calls} ({failed} failed); sentences flagged: {flagged}, shown: {shown}.':
        'Modelaanroepen: {calls} ({failed} mislukt); gemarkeerde zinnen: {flagged}, getoond: {shown}.',
    'Sentences checked ({count})':
        'Gecontroleerde zinnen ({count})',
    'Checking uncited text':
        'Tekst zonder bronvermelding controleren',
    'Check flagged citations against general knowledge':
        'Gemarkeerde bronvermeldingen toetsen aan algemene kennis',
    'Verify All also asks the model, without showing it the source, whether it has a reason to believe each flagged claim is wrong. Those it doubts get a small "?", with its reason in the details, and come first among equally serious problems under "Most serious first". The others are left as they are: not being doubted does not make a claim true. A few extra model calls per article.':
        '‘Alle bronvermeldingen controleren’ vraagt het model ook, zonder het de bron te tonen, of het reden heeft om te denken dat elke gemarkeerde bewering onjuist is. Beweringen waaraan het twijfelt, krijgen een klein ‘?’, met de reden in de details, en komen bij ‘Ernstigste eerst’ bovenaan tussen even ernstige problemen. De rest blijft zoals hij is: dat het model niet twijfelt, maakt een bewering niet waar. Een paar extra modelaanroepen per artikel.',
    'Checking flagged claims against general knowledge':
        'Gemarkeerde beweringen toetsen aan algemene kennis',
    'Without reading the source, the model believes: {comment}':
        'Zonder de bron te lezen, denkt het model: {comment}',
    'Without reading the source, the model doubts this claim':
        'Zonder de bron te lezen, twijfelt het model aan deze bewering',
    'Runs one more check on each flagged citation to tell a contradicted key fact from a missing minor detail. Costs one extra model call per flagged citation.':
        'Voert voor elke gemarkeerde bronvermelding een extra controle uit om een tegengesproken kernfeit te onderscheiden van een ontbrekend detail. Dit kost één extra modelaanroep per gemarkeerde bronvermelding.',
    'Checking severity…': 'Ernst controleren…',
    'Checking severity of [{num}]': 'Ernst van [{num}] controleren',
    'Severity': 'Ernst',
    'Key fact contradicted': 'Kernfeit tegengesproken',
    'Detail contradicted': 'Detail tegengesproken',
    'Key fact not in source': 'Kernfeit staat niet in de bron',
    'Only a minor detail missing': 'Alleen een klein detail ontbreekt',
    'Unclear: source only partly read': 'Onduidelijk: bron slechts gedeeltelijk gelezen',
    'Unclear: not every cited source was read': 'Onduidelijk: niet alle geciteerde bronnen zijn gelezen',
    'Second check found it supported': 'Tweede controle vond ondersteuning',
    'Not ranked': 'Niet gerangschikt',
    'Contradicted': 'Tegengesproken',
    'Not in source': 'Niet in de bron',
    '(minor)': '(klein)',
    'Order': 'Volgorde',
    'Article order': 'Volgorde in artikel',
    'Most serious first': 'Ernstigste eerst',

    // Verifier tab + first-run notification
    'Verify': 'Controleren',
    'Verify claims against sources': 'Beweringen controleren aan de hand van bronnen',
    'Source Verifier': 'Source Verifier',
    'Source Verifier installed — click the ':
        'Source Verifier is geïnstalleerd — klik op het tabblad ',
    ' tab to get started.': ' om aan de slag te gaan.',

    // Source display
    '✓ PDF content extracted{pageInfo}': '✓ PDF-inhoud geëxtraheerd{pageInfo}',
    ' (page {page} of {total})': ' (pagina {page} van {total})',
    ' ({pages} pages)': ' ({pages} pagina’s)',
    '✓ Content fetched successfully': '✓ Inhoud opgehaald',
    'Content will be fetched by AI during verification.':
        'De AI haalt de inhoud op tijdens de controle.',
    '⚠ The source is long and can only be checked partially.':
        '⚠ De bron is lang en kan slechts gedeeltelijk worden gecontroleerd.',
    'Source URL:': 'Bron-URL:',
    'No URL found. Please paste the source text below:':
        'Geen URL gevonden. Plak de brontekst hieronder:',
    'Manual Source Text:': 'Handmatig ingevoerde brontekst:',
    'No source loaded.': 'Geen bron geladen.',
    'Click "Verify Claim" to verify the selected claim against the source.':
        'Klik op ‘Bewering controleren’ om de geselecteerde bewering aan de hand van de bron te controleren.',
    'Part of a group of {count} citations: {numbers}':
        'Onderdeel van een groep van {count} bronvermeldingen: {numbers}',

    // Verdicts (full, shown for a single verification)
    'SUPPORTED': 'ONDERSTEUND',
    'PARTIALLY SUPPORTED': 'GEDEELTELIJK ONDERSTEUND',
    'NOT SUPPORTED': 'NIET ONDERSTEUND',
    'SOURCE UNAVAILABLE': 'BRON NIET BESCHIKBAAR',
    'ERROR': 'FOUT',
    // Verdicts (short, shown on report cards/chips)
    'Supported': 'Ondersteund',
    'Partial': 'Gedeeltelijk',
    'Not Supported': 'Niet ondersteund',
    'Unavailable': 'Niet beschikbaar',
    // Reason tag on a 'not supported' verdict
    'Contradiction': 'Tegenstrijdigheid',
    'Omission': 'Ontbrekende informatie',

    // Report progress
    'Checking citation [{num}]': 'Bronvermelding [{num}] controleren',
    'Fetching source for [{num}]': 'Bron voor [{num}] ophalen',
    'Verifying citation [{num}]': 'Bronvermelding [{num}] verifiëren',
    'Rate limited, retrying in {secs}s...':
        'Aanvraaglimiet bereikt, nieuwe poging over {secs} s…',
    'Checking combined sources {token}': 'Gecombineerde bronnen {token} controleren',
    'Cancelled after {done} of {total} citations': 'Geannuleerd na {done} van {total} bronvermeldingen',
    'Cancelled after {done} of {total} citation': 'Geannuleerd na {done} van {total} bronvermelding',
    ' · ~{duration} remaining': ' · nog ongeveer {duration}',
    '{s}s': '{s}s',
    '{m}m {s}s': '{m}m {s}s',

    // Report summary
    'supported': 'ondersteund',
    'partial': 'gedeeltelijk',
    'not supported': 'niet ondersteund',
    'unavailable': 'niet beschikbaar',
    'errors': 'fouten',
    'skipped': 'overgeslagen',
    'Skipped': 'Overgeslagen',
    'Show {label} citations': 'Toon bronvermeldingen: {label}',
    'Hide {label} citations': 'Verberg bronvermeldingen: {label}',
    '{count} citations checked': '{count} bronvermeldingen gecontroleerd',
    '{count} citation checked': '{count} bronvermelding gecontroleerd',
    '{citations} citations across {claims} claims':
        '{citations} bronvermeldingen bij {claims} beweringen',
    '{citations} citations across {claims} claim':
        '{citations} bronvermeldingen bij {claims} bewering',
    ' · {input} input + {output} output tokens':
        ' · {input} invoer- + {output} uitvoertokens',
    'Revision: ': 'Versie: ',

    // Report cards / groups
    '⚠ Source is long, only partially checked.':
        '⚠ Bron is lang en slechts gedeeltelijk gecontroleerd.',
    '⚠ Combined sources are long, only partially checked.':
        '⚠ Gecombineerde bronnen zijn lang en slechts gedeeltelijk gecontroleerd.',
    'Checking combined sources…': 'Gecombineerde bronnen controleren…',
    'All citations are hidden by the current filters. Click a filter above to show them.':
        'Alle bronvermeldingen zijn verborgen door de huidige filters. Klik hierboven op een filter om ze te tonen.',

    // Notifications / dialogs
    'Report copied to clipboard!': 'Rapport gekopieerd naar het klembord!',
    'No citations found on this page.': 'Geen bronvermeldingen gevonden op deze pagina.',
    'Are you sure you want to remove the stored API key?':
        'Weet je zeker dat je de opgeslagen API-sleutel wilt verwijderen?',
    'Enter your {name} API Key...': 'Voer je API-sleutel voor {name} in…',
    'Set {name} API Key': 'API-sleutel voor {name} instellen',
    'Enter your {name} API Key to enable source verification:':
        'Voer je API-sleutel voor {name} in om broncontrole in te schakelen:',
    'Estimated time: ~{minutes} minutes.\n\nContinue?':
        'Geschatte tijd: ongeveer {minutes} minuten.\n\nDoorgaan?',
    'Estimated time: ~{minutes} minute.\n\nContinue?':
        'Geschatte tijd: ongeveer {minutes} minuut.\n\nDoorgaan?',

    // Generated result comments
    'No URL found in reference': 'Geen URL gevonden in de bronvermelding',
    'None of the grouped sources could be retrieved.':
        'Geen van de bronnen in de groep kon worden opgehaald.',
    'Could not fetch source content': 'Broninhoud kon niet worden opgehaald',

    // Exported reports (wikitext + plain text)
    'Citation verification report': 'Rapport over bronvermeldingscontrole',
    'This is an experimental check of the article sources by [[User:Alaexis/AI_Source_Verification|Source Verifier]]. Treat it with caution, be aware of its [[User:Alaexis/AI_Source_Verification#Limitations|limitations]] and feel free to leave feedback at [[User_talk:Alaexis/AI_Source_Verification|the talk page]].':
        'Dit is een experimentele controle van de artikelbronnen door [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]]. Gebruik de resultaten met voorzichtigheid, houd rekening met de [[:en:User:Alaexis/AI_Source_Verification#Limitations|beperkingen]] en laat gerust feedback achter op de [[:en:User_talk:Alaexis/AI_Source_Verification|overlegpagina]].',
    'Revision checked: ': 'Gecontroleerde versie: ',
    '! # !! Claim !! Verdict !! Source !! Quote !! Comments':
        '! # !! Bewering !! Oordeel !! Bron !! Citaat !! Opmerkingen',
    '{{tick}} Supported': '{{tick}} Ondersteund',
    '{{bang}} Partially supported': '{{bang}} Gedeeltelijk ondersteund',
    '{{cross}} Not supported': '{{cross}} Niet ondersteund',
    '{{hmmm}} Source unavailable': '{{hmmm}} Bron niet beschikbaar',
    "''(Combined sources are long, only partially checked.)''":
        "''(Gecombineerde bronnen zijn lang en slechts gedeeltelijk gecontroleerd.)''",
    "''(Source is long, only partially checked.)''":
        "''(Bron is lang en slechts gedeeltelijk gecontroleerd.)''",
    '(combined)': '(gecombineerd)',
    // Link text for the source column of the wikitext table: [url source]
    'source': 'bron',
    "'''Summary:''' {supported} supported, {partial} partially supported, {notSupported} not supported, {unavailable} source unavailable out of {claims}.": 
        "'''Samenvatting:''' {supported} ondersteund, {partial} gedeeltelijk ondersteund, {notSupported} niet ondersteund, {unavailable} bron niet beschikbaar van de {claims}.",
    'Not checked: {count} (claim too short, or the check failed).': 'Niet gecontroleerd: {count} (bewering te kort, of de controle mislukte).',
    '{count} citations': '{count} bronvermeldingen',
    '{count} citation': '{count} bronvermelding',
    '{claims} claims ({citations} citations)': '{claims} beweringen ({citations} bronvermeldingen)',
    '{claims} claim ({citations} citations)': '{claims} bewering ({citations} bronvermeldingen)',
    'a PublicAI-hosted open-source LLM': 'een open-sourcetaalmodel gehost door PublicAI',
    'a HuggingFace-hosted open-source LLM ({model})':
        'een open-sourcetaalmodel gehost door HuggingFace ({model})',
    'a Wikimedia Lift Wing-hosted open-source LLM ({model})':
        'een open-sourcetaalmodel gehost door Wikimedia Lift Wing ({model})',
    'Generated by [[User:Alaexis/AI_Source_Verification|Source Verifier]] {version} using {model} on ~~~~~.':
        'Gegenereerd door [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]] {version} met {model} op ~~~~~.',
    ' Tokens used: {input} input, {output} output.':
        ' Tokens gebruikt: {input} invoer, {output} uitvoer.',
    'Citation Verification Report: {title}': 'Rapport over bronvermeldingscontrole: {title}',
    'Provider: {name}': 'Aanbieder: {name}',
    'Revision: {rev}': 'Versie: {rev}',
    'Claim: {text}': 'Bewering: {text}',
    'Sources: {urls}': 'Bronnen: {urls}',
    'Source: {url}': 'Bron: {url}',
    'Quote: "{text}"': 'Citaat: "{text}"',
    'Comments: {text}': 'Opmerkingen: {text}',
    'From the source': 'Uit de bron',
    'Note: Combined sources are long, only partially checked.':
        'Opmerking: gecombineerde bronnen zijn lang en slechts gedeeltelijk gecontroleerd.',
    'Note: Source is long, only partially checked.':
        'Opmerking: bron is lang en slechts gedeeltelijk gecontroleerd.',
    'Tokens used: {input} input, {output} output':
        'Tokens gebruikt: {input} invoer, {output} uitvoer',
    // Sidebar chrome and the state-driven panel
    'Settings': 'Instellingen',
    'Done': 'Gereed',
    'Open settings': 'Instellingen openen',
    'Upload PDF': 'PDF uploaden',
    'or paste the text below': 'of plak de tekst hieronder',
    'Click any citation number in the article to check whether its source actually supports the claim.':
        'Klik op een bronvermeldingsnummer in het artikel om te controleren of de bron de bewering daadwerkelijk ondersteunt.',
    'Ready · free, no setup needed': 'Gereed · gratis, geen configuratie nodig',
    'Ready · using your API key': 'Gereed · je API-sleutel wordt gebruikt',
    'Add an API key in settings to start':
        'Voeg een API-sleutel toe via Instellingen om te beginnen',
    'Checking citations…': 'Bronvermeldingen controleren…',
    'Model: {model}': 'Model: {model}',
    // Verdict framing: the assessment is attributed, and each verdict says
    // what the editor should do next.
    'AI assessment': 'AI-beoordeling',
    'Read the source before changing the article — this is a machine reading, not a fact.':
        'Lees de bron voordat je het artikel aanpast — dit is een geautomatiseerde lezing, geen feit.',
    'Spot-check the source yourself — this is a machine reading, not a fact.':
        'Controleer de bron zelf — dit is een geautomatiseerde lezing, geen feit.',
    'The tool could not read this source. Try pasting the text or uploading a PDF.':
        'De tool kon deze bron niet lezen. Probeer de tekst te plakken of een PDF te uploaden.',
    'How accurate is this?': 'Hoe nauwkeurig is dit?',
    'Measured against 186 human-labelled citations, a "not supported" flag was confirmed by a reviewer roughly two thirds of the time. Treat every verdict as a reason to read the source, not as a conclusion.':
        'Bij een vergelijking met 186 door mensen beoordeelde bronvermeldingen werd een melding ‘niet ondersteund’ in ongeveer twee derde van de gevallen door een beoordelaar bevestigd. Zie elk oordeel als aanleiding om de bron te lezen, niet als conclusie.',

    // Status strip
    'Could not extract claim text': 'Beweringstekst kon niet worden geëxtraheerd',
    'Skipped (claim too short to check)': 'Overgeslagen (bewering te kort om te controleren)',
    'Skipped: the text before this citation ("{claim}") is too short to check as a claim.':
        'Overgeslagen: de tekst vóór deze bronvermelding ("{claim}") is te kort om als bewering te controleren.',
    'The text before this citation is too short to check as a claim.':
        'De tekst vóór deze bronvermelding is te kort om als bewering te controleren.',
    'No URL found in reference. Please paste the source text below.':
        'Geen URL gevonden in de bronvermelding. Plak de brontekst hieronder.',
    'Google Books sources cannot be fetched. Please paste the source text below.':
        'Bronnen van Google Books kunnen niet worden opgehaald. Plak de brontekst hieronder.',
    'Fetching source content...': 'Broninhoud ophalen…',
    'Could not fetch source{status}{reason}. Please paste the source text below.':
        'Bron{status}{reason} kon niet worden opgehaald. Plak de brontekst hieronder.',
    'Source fetched. Ready to verify.': 'Bron opgehaald. Klaar om te controleren.',
    'Ready to verify claim against source': 'Klaar om de bewering aan de hand van de bron te controleren',
    'Error: {message}': 'Fout: {message}',
    'Please enter some source text': 'Voer brontekst in',
    'Source text loaded (trimmed to {count} characters). Ready to verify.':
        'Brontekst geladen (ingekort tot {count} tekens). Klaar om te controleren.',
    'Source text loaded. Ready to verify.': 'Brontekst geladen. Klaar om te controleren.',
    'Cancelled': 'Geannuleerd',
    'Please choose a PDF file.': 'Kies een PDF-bestand.',
    'Reading {name}…': '{name} lezen…',
    'This PDF has no selectable text (it looks scanned). Please paste the relevant passage instead.':
        'Deze PDF bevat geen selecteerbare tekst (het lijkt een scan). Plak in plaats daarvan de relevante passage.',
    'Loaded text from {name}. Ready to verify.': 'Tekst uit {name} geladen. Klaar om te controleren.',
    'Could not read that PDF: {message}. Try pasting the text instead.':
        'Deze PDF kon niet worden gelezen: {message}. Probeer de tekst te plakken.',
    'Switched to {name}': 'Overgeschakeld naar {name}',
    'Paste replacement source text below, then click Load Text.':
        'Plak hieronder vervangende brontekst en klik daarna op Tekst laden.',
    'This provider does not require an API key.': 'Voor deze aanbieder is geen API-sleutel nodig.',
    'API key set successfully!': 'API-sleutel ingesteld!',
    'This provider does not use a stored API key.': 'Deze aanbieder gebruikt geen opgeslagen API-sleutel.',
    'API key removed successfully!': 'API-sleutel verwijderd!',
    'Missing API key (for this provider), claim, or source content':
        'API-sleutel (voor deze aanbieder), bewering of broninhoud ontbreekt',
    'Verifying claim against source...': 'Bewering aan de hand van de bron controleren…',
    'Verification complete!': 'Controle voltooid!',

    // Pre-filled wiki edit summary
    'source does not support claim (checked with [[User:Alaexis/AI_Source_Verification|Source Verifier]])':
        'bron ondersteunt bewering niet (gecontroleerd met [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]])',
    // Saved reports (core/saved-reports.js): the main view's list
    'Previous reports': 'Eerdere rapporten',
    'Saved in this browser only. Nothing is stored on the wiki.': 'Alleen in deze browser opgeslagen. Er wordt niets op de wiki bewaard.',
    '{time} · this revision': '{time} · deze versie',
    '{time} · revision {rev}': '{time} · versie {rev}',
    '{count} citation checked, {flagged} flagged': '{count} bronvermelding gecontroleerd, {flagged} gemarkeerd',
    '{count} citations checked, {flagged} flagged': '{count} bronvermeldingen gecontroleerd, {flagged} gemarkeerd',
    '{done} of {total} citations checked, {flagged} flagged': '{done} van {total} bronvermeldingen gecontroleerd, {flagged} gemarkeerd',
    'Interrupted': 'Onderbroken',
    'In progress in another tab': 'Bezig in een ander tabblad',
    'Interrupted after {done} of {total} citation': 'Onderbroken na {done} van {total} bronvermelding',
    'Interrupted after {done} of {total} citations': 'Onderbroken na {done} van {total} bronvermeldingen',
    'This report could not be saved in the browser.': 'Dit rapport kon niet in de browser worden opgeslagen.',
};

// Polish. Terms follow pl.wikipedia: citation = przypis (the "Przypisy"
// section, "brak przypisów"), source = źródło, lead = wstęp, body = treść
// artykułu, revision = wersja, talk page = strona dyskusji, wikitext =
// wikikod, upload = prześlij (as in "Prześlij plik"). Claim = stwierdzenie
// (neuter, so verdicts agree: potwierdzone / niepotwierdzone), verdict =
// ocena, provider = dostawca.
// Register follows pl.wikipedia's interface: the imperative for actions
// ("Zapisz", "Anuluj", "Wklej tekst"), which is not gendered in Polish;
// gendered forms (past tense "-łeś/-łaś", "jesteś pewien/pewna") are
// avoided, as MediaWiki's Polish messages do.
// Polish plurals have three forms (1, 2–4, 5+) and the tool's keys only
// two, so a plural key either puts the number in a genitive phrase, where
// one form serves every number ("po 3 z 10 przypisów"), or uses a
// "label: number" line ("Sprawdzone przypisy: {count}"), as the Russian
// table does. The wikitext report uses plain glyphs rather than
// {{tick}}-style templates: pl.wikipedia's {{Tak}} / {{Nie}} style a whole
// table cell and would break these cells.
const PL_MESSAGES = {
    // Sidebar structure
    'Selected Claim': 'Wybrane stwierdzenie',
    'Click on a reference number [1] next to a claim to verify it against its source.':
        'Kliknij numer przypisu [1] przy stwierdzeniu, aby sprawdzić je ze źródłem.',
    'Source Content': 'Treść źródła',
    'No source loaded yet.': 'Nie wczytano jeszcze źródła.',
    'Verification Result': 'Wynik weryfikacji',

    // Buttons and inputs
    'Close': 'Zamknij',
    'Set API Key': 'Ustaw klucz API',
    'Verify Claim': 'Sprawdź stwierdzenie',
    'Verifying...': 'Sprawdzanie…',
    'Change Key': 'Zmień klucz',
    'Remove API Key': 'Usuń klucz API',
    'Paste the source text here...': 'Wklej tutaj tekst źródła…',
    'Load Text': 'Wczytaj tekst',
    'Cancel': 'Anuluj',
    'Paste source text manually': 'Wklej tekst źródła ręcznie',
    'Replace the fetched source content with text you paste in (e.g., the full article from The Wikipedia Library)':
        'Zastąp pobraną treść źródła wklejonym tekstem (np. pełnym artykułem z The Wikipedia Library)',
    'Verify All Citations': 'Sprawdź wszystkie przypisy',
    'Stop': 'Zatrzymaj',
    'Back to Report': 'Wróć do raportu',
    'Save': 'Zapisz',
    'Give feedback': 'Prześlij opinię',

    // Feedback controls
    'Was this right?': 'Czy to trafna ocena?',
    'Yes': 'Tak',
    'No': 'Nie',
    'This verdict looks right': 'Ta ocena wygląda na trafną',
    'This verdict looks wrong': 'Ta ocena wygląda na błędną',
    'What should it have been?': 'Jaka powinna być ocena?',
    'Thanks — recorded.': 'Dziękujemy — zapisano.',
    'Could not record that, sorry.': 'Niestety nie udało się tego zapisać.',
    'Comment': 'Komentarz',
    'Edit Section': 'Edytuj sekcję',

    // Provider info
    '✓ Using your {name} API key': '✓ Używany jest Twój klucz API {name}',
    '✓ Free to use. Optional: ': '✓ Bezpłatne. Opcjonalnie: ',
    'add your {name} API key': 'dodaj swój klucz API {name}',
    '✓ Free to use': '✓ Bezpłatne',
    'API key configured for {name}': 'Klucz API dla {name} jest ustawiony',
    'API key required for {name}': '{name} wymaga klucza API',
    'Version {version}': 'Wersja {version}',
    'Changes and older versions': 'Zmiany i starsze wersje',
    'Results are logged for research. Your username is not recorded.':
        'Wyniki są zapisywane do celów badawczych. Twoja nazwa użytkownika nie jest zapisywana.',
    'Claim scope': 'Zakres stwierdzenia',
    'Full claim': 'Całe stwierdzenie',
    'Last sentence only': 'Tylko ostatnie zdanie',
    '"Last sentence only" avoids flagging a multi-sentence claim as unsupported just because an earlier sentence lacks a citation.':
        'Opcja „Tylko ostatnie zdanie” zapobiega oznaczaniu stwierdzenia złożonego z kilku zdań jako niepotwierdzonego tylko dlatego, że wcześniejsze zdanie nie ma przypisu.',
    'Rank problems by severity': 'Szereguj problemy według wagi',
    'Verify All also checks each sentence of the lead against the rest of the article, since a lead statement may be sourced in the body instead. A lead citation found to support only part of its claim is then set aside rather than counted as a problem. A few extra model calls per article.':
        '„Sprawdź wszystkie przypisy” porównuje też każde zdanie wstępu z resztą artykułu, ponieważ informacja we wstępie może mieć źródło w treści artykułu. Przypis we wstępie, który potwierdza tylko część stwierdzenia, zostaje wtedy odłożony, a nie liczony jako problem. Kilka dodatkowych zapytań do modelu na artykuł.',
    'Check the lead against the body': 'Porównaj wstęp z treścią artykułu',
    'This citation is in the lead, where a statement can be supported by the article body instead of its own citation. This verdict may only mean the source backs part of the sentence. Verify All Citations also checks the lead against the body.':
        'Ten przypis jest we wstępie, gdzie informację może potwierdzać treść artykułu zamiast własnego przypisu. Ta ocena może oznaczać jedynie, że źródło potwierdza część zdania. „Sprawdź wszystkie przypisy” porównuje też wstęp z treścią artykułu.',
    'Set aside: lead': 'Odłożone: wstęp',
    'In the lead, a statement can be supported by the article body instead of its own citation, so a lead citation that backs only part of its claim, or none of it, is not counted as a problem. The lead check above covers what the body says. These are worth a look when the claim is contentious.':
        'We wstępie informację może potwierdzać treść artykułu zamiast własnego przypisu, dlatego przypis we wstępie, który potwierdza tylko część stwierdzenia albo nic z niego, nie jest liczony jako problem. Porównanie wstępu powyżej pokazuje, co zawiera treść artykułu. Warto do nich zajrzeć, gdy stwierdzenie jest sporne.',
    '{covered} of {total} lead sentences are covered in the body.':
        'Zdania wstępu obecne w treści artykułu: {covered} z {total}.',
    'The body is long, so only the sections closest to the lead were sent. A sentence reported as not covered may be in a section that was left out.':
        'Treść artykułu jest długa, więc wysłano tylko sekcje najbliższe wstępowi. Zdanie oznaczone jako nieobecne w treści może się znajdować w pominiętej sekcji.',
    'Covered in the body ({count})': 'Obecne w treści artykułu ({count})',
    'Lead vs body': 'Wstęp a treść artykułu',
    'Contradicts the body': 'Sprzeczne z treścią artykułu',
    'Not covered in the body': 'Brak w treści artykułu',
    'From the body': 'Z treści artykułu',
    'Section: {section}': 'Sekcja: {section}',
    'Checking the lead against the body': 'Porównywanie wstępu z treścią artykułu',
    '! Lead sentence !! Finding !! Quote from the body !! Comments':
        '! Zdanie wstępu !! Wynik !! Cytat z treści artykułu !! Komentarz',
    'Lead sentence: {text}': 'Zdanie wstępu: {text}',
    'This article has no body to check the lead against.':
        'Ten artykuł nie ma treści poza wstępem, z którą można by porównać wstęp.',
    '{count} lead citation set aside': '{count} przypis we wstępie odłożony',
    '{count} lead citations set aside': 'Odłożone przypisy we wstępie: {count}',
    'Citations': 'Przypisy',
    'Details': 'Szczegóły',
    'Edit section': 'Edytuj sekcję',
    'Back': 'Wstecz',
    'Copy report': 'Kopiuj raport',
    'Wikitext': 'Wikikod',
    'Plain text': 'Zwykły tekst',
    '{count} hidden by filter': 'Ukryte przez filtr: {count}',
    'runs after the citations': 'po sprawdzeniu przypisów',
    'checking, {done} of {total}': 'sprawdzanie, {done} z {total}',
    '{covered} of {total} sentences covered': 'zdania obecne w treści: {covered} z {total}',
    'not checked (stopped)': 'nie sprawdzono (zatrzymano)',
    '{count} lead sentence could not be checked.':
        'Nie udało się sprawdzić {count} zdania wstępu.',
    '{count} lead sentences could not be checked.':
        'Niesprawdzone zdania wstępu: {count}.',
    '{count} lead citation was set aside: its source backs only part of its claim, which in the lead the body may cover.':
        'Odłożono {count} przypis we wstępie: jego źródło potwierdza tylko część stwierdzenia, a we wstępie resztę może potwierdzać treść artykułu.',
    '{count} lead citations were set aside: their sources back only part of their claims, which in the lead the body may cover.':
        'Odłożone przypisy we wstępie: {count}. Ich źródła potwierdzają tylko część stwierdzeń, a we wstępie resztę może potwierdzać treść artykułu.',
    // Uncited-text check (core/uncited-check.js)
    'Check uncited text against general knowledge':
        'Sprawdzaj tekst bez przypisów na podstawie wiedzy ogólnej',
    'With a free provider this check runs on {model}; with a provider that uses an API key of its own, on that provider\'s model.':
        'U bezpłatnego dostawcy to sprawdzenie korzysta z modelu {model}, a u dostawcy z własnym kluczem API – z modelu tego dostawcy.',
    'Verify All also checks the sentences that have no citation against the model\'s general knowledge, and lists up to three that look wrong, so a source can be found for them. The model can be wrong about a correct sentence, so this is a prompt to look, not a finding. A few extra model calls per article.':
        '„Sprawdź wszystkie przypisy” sprawdza też zdania bez przypisów na podstawie ogólnej wiedzy modelu i wskazuje do trzech, które wyglądają na błędne, aby można było znaleźć dla nich źródło. Model może się mylić co do poprawnego zdania, więc to sygnał, by się przyjrzeć, a nie ustalenie. Kilka dodatkowych zapytań do modelu na artykuł.',
    'Uncited text':
        'Tekst bez przypisów',
    '{count} of {total} sentences may be wrong':
        'możliwe błędy: {count} z {total} zdań',
    'nothing found in {total} sentences':
        'nic nie znaleziono (zdania: {total})',
    'no uncited sentences to check':
        'brak zdań bez przypisów do sprawdzenia',
    'could not read the article text':
        'nie udało się odczytać tekstu artykułu',
    'nothing found in {checked} of {total} sentences':
        'nic nie znaleziono (sprawdzone zdania: {checked} z {total})',
    'Checked with {model}, against its general knowledge rather than a source. A finding is a reason to look for a source before changing anything.':
        'Sprawdzono modelem {model} na podstawie jego wiedzy ogólnej, a nie źródła. Wskazanie to powód, by poszukać źródła przed wprowadzeniem jakichkolwiek zmian.',
    'Only the first {count} of {total} sentences with no citation were checked.':
        'Sprawdzono tylko pierwsze zdania bez przypisów: {count} z {total}.',
    'Stopped after {done} of {total} sentences.':
        'Zatrzymano po {done} z {total} zdań.',
    '{count} sentence with no citation could not be checked.':
        'Nie udało się sprawdzić {count} zdania bez przypisu.',
    '{count} sentences with no citation could not be checked.':
        'Niesprawdzone zdania bez przypisów: {count}.',
    'Doubted: “{text}”':
        'Wątpliwe: „{text}”',
    'No citation, may be wrong':
        'Bez przypisu, może być błędne',
    'Run only this check on this article':
        'Uruchom tylko to sprawdzenie w tym artykule',
    'A check is already running.':
        'Sprawdzanie już trwa.',
    'Paragraphs read: {paragraphs}; sentences: {sentences} ({cited} with a citation, {uncited} without).':
        'Przeczytane akapity: {paragraphs}; zdania: {sentences} (z przypisem: {cited}, bez przypisu: {uncited}).',
    'Left out: {short} too short, {leadIns} introducing a list or quotation.':
        'Pominięte: zbyt krótkie – {short}, wprowadzające listę lub cytat – {leadIns}.',
    'Model calls: {calls} ({failed} failed); sentences flagged: {flagged}, shown: {shown}.':
        'Zapytania do modelu: {calls} (nieudane: {failed}); oznaczone zdania: {flagged}, pokazane: {shown}.',
    'Sentences checked ({count})':
        'Sprawdzone zdania ({count})',
    'Checking uncited text':
        'Sprawdzanie tekstu bez przypisów',
    'Check flagged citations against general knowledge':
        'Sprawdzaj oznaczone przypisy na podstawie wiedzy ogólnej',
    'Verify All also asks the model, without showing it the source, whether it has a reason to believe each flagged claim is wrong. Those it doubts get a small "?", with its reason in the details, and come first among equally serious problems under "Most serious first". The others are left as they are: not being doubted does not make a claim true. A few extra model calls per article.':
        '„Sprawdź wszystkie przypisy” pyta też model, bez pokazywania mu źródła, czy ma powód sądzić, że oznaczone stwierdzenie jest błędne. Te, w które wątpi, dostają mały znak „?” z uzasadnieniem w szczegółach i przy sortowaniu „Najpoważniejsze najpierw” trafiają na początek wśród równie poważnych problemów. Pozostałe zostają bez zmian: brak wątpliwości modelu nie oznacza, że stwierdzenie jest prawdziwe. Kilka dodatkowych zapytań do modelu na artykuł.',
    'Checking flagged claims against general knowledge':
        'Sprawdzanie oznaczonych stwierdzeń na podstawie wiedzy ogólnej',
    'Without reading the source, the model believes: {comment}':
        'Bez czytania źródła model uważa: {comment}',
    'Without reading the source, the model doubts this claim':
        'Bez czytania źródła model wątpi w to stwierdzenie',
    'Runs one more check on each flagged citation to tell a contradicted key fact from a missing minor detail. Costs one extra model call per flagged citation.':
        'Przeprowadza dodatkowe sprawdzenie każdego oznaczonego przypisu, aby odróżnić sprzeczność w kluczowym fakcie od braku drobnego szczegółu. Kosztuje jedno dodatkowe zapytanie do modelu na każdy oznaczony przypis.',
    'Checking severity…': 'Ocenianie wagi…',
    'Checking severity of [{num}]': 'Ocenianie wagi [{num}]',
    'Severity': 'Waga',
    'Key fact contradicted': 'Źródło przeczy kluczowemu faktowi',
    'Detail contradicted': 'Źródło przeczy szczegółowi',
    'Key fact not in source': 'Brak kluczowego faktu w źródle',
    'Only a minor detail missing': 'Brakuje tylko drobnego szczegółu',
    'Unclear: source only partly read': 'Niejasne: źródło przeczytane tylko częściowo',
    'Unclear: not every cited source was read': 'Niejasne: nie przeczytano wszystkich źródeł',
    'Second check found it supported': 'Drugie sprawdzenie je potwierdziło',
    'Not ranked': 'Bez oceny wagi',
    'Contradicted': 'Sprzeczne',
    'Not in source': 'Brak w źródle',
    '(minor)': '(drobne)',
    'Order': 'Kolejność',
    'Article order': 'Kolejność w artykule',
    'Most serious first': 'Najpoważniejsze najpierw',

    // Verifier tab + first-run notification
    'Verify': 'Weryfikuj',
    'Verify claims against sources': 'Weryfikuj stwierdzenia na podstawie źródeł',
    'Source Verifier': 'Source Verifier',
    'Source Verifier installed — click the ':
        'Zainstalowano Source Verifier — kliknij zakładkę ',
    ' tab to get started.': ', aby rozpocząć.',

    // Source display
    '✓ PDF content extracted{pageInfo}': '✓ Wyodrębniono treść PDF{pageInfo}',
    ' (page {page} of {total})': ' (strona {page} z {total})',
    ' ({pages} pages)': ' (strony: {pages})',
    '✓ Content fetched successfully': '✓ Pobrano treść',
    'Content will be fetched by AI during verification.':
        'Treść zostanie pobrana przez AI podczas weryfikacji.',
    '⚠ The source is long and can only be checked partially.':
        '⚠ Źródło jest długie i można je sprawdzić tylko częściowo.',
    'Source URL:': 'Adres URL źródła:',
    'No URL found. Please paste the source text below:':
        'Nie znaleziono adresu URL. Wklej tekst źródła poniżej:',
    'Manual Source Text:': 'Ręcznie wklejony tekst źródła:',
    'No source loaded.': 'Nie wczytano źródła.',
    'Click "Verify Claim" to verify the selected claim against the source.':
        'Kliknij „Sprawdź stwierdzenie”, aby sprawdzić wybrane stwierdzenie ze źródłem.',
    'Part of a group of {count} citations: {numbers}':
        'Należy do grupy {count} przypisów: {numbers}',

    // Verdicts (full, shown for a single verification)
    'SUPPORTED': 'POTWIERDZONE',
    'PARTIALLY SUPPORTED': 'CZĘŚCIOWO POTWIERDZONE',
    'NOT SUPPORTED': 'NIEPOTWIERDZONE',
    'SOURCE UNAVAILABLE': 'ŹRÓDŁO NIEDOSTĘPNE',
    'ERROR': 'BŁĄD',
    // Verdicts (short, shown on report cards/chips)
    'Supported': 'Potwierdzone',
    'Partial': 'Częściowo',
    'Not Supported': 'Niepotwierdzone',
    'Unavailable': 'Niedostępne',
    // Reason tag on a 'not supported' verdict
    'Contradiction': 'Sprzeczność',
    'Omission': 'Brak informacji',

    // Report progress
    'Checking citation [{num}]': 'Sprawdzanie przypisu [{num}]',
    'Fetching source for [{num}]': 'Pobieranie źródła dla [{num}]',
    'Verifying citation [{num}]': 'Weryfikacja przypisu [{num}]',
    'Rate limited, retrying in {secs}s...':
        'Przekroczono limit zapytań, ponowna próba za {secs} s…',
    'Checking combined sources {token}': 'Sprawdzanie połączonych źródeł {token}',
    'Cancelled after {done} of {total} citations': 'Anulowano po {done} z {total} przypisów',
    'Cancelled after {done} of {total} citation': 'Anulowano po {done} z {total} przypisu',
    ' · ~{duration} remaining': ' · pozostało ok. {duration}',
    '{s}s': '{s}s',
    '{m}m {s}s': '{m}m {s}s',

    // Report summary
    'supported': 'potwierdzone',
    'partial': 'częściowo',
    'not supported': 'niepotwierdzone',
    'unavailable': 'niedostępne',
    'errors': 'błędy',
    'skipped': 'pominięte',
    'Skipped': 'Pominięte',
    'Show {label} citations': 'Pokaż przypisy: {label}',
    'Hide {label} citations': 'Ukryj przypisy: {label}',
    '{count} citations checked': 'Sprawdzone przypisy: {count}',
    '{count} citation checked': 'Sprawdzono {count} przypis',
    '{citations} citations across {claims} claims':
        'Przypisy: {citations}, stwierdzenia: {claims}',
    '{citations} citations across {claims} claim':
        'Przypisy: {citations}, stwierdzenie: {claims}',
    ' · {input} input + {output} output tokens':
        ' · tokeny: {input} wejściowe + {output} wyjściowe',
    'Revision: ': 'Wersja: ',

    // Report cards / groups
    '⚠ Source is long, only partially checked.':
        '⚠ Źródło jest długie, sprawdzono je tylko częściowo.',
    '⚠ Combined sources are long, only partially checked.':
        '⚠ Połączone źródła są długie, sprawdzono je tylko częściowo.',
    'Checking combined sources…': 'Sprawdzanie połączonych źródeł…',
    'All citations are hidden by the current filters. Click a filter above to show them.':
        'Wszystkie przypisy są ukryte przez bieżące filtry. Kliknij filtr powyżej, aby je pokazać.',

    // Notifications / dialogs
    'Report copied to clipboard!': 'Skopiowano raport do schowka!',
    'No citations found on this page.': 'Na tej stronie nie znaleziono przypisów.',
    'Are you sure you want to remove the stored API key?':
        'Czy na pewno chcesz usunąć zapisany klucz API?',
    'Enter your {name} API Key...': 'Wpisz swój klucz API {name}…',
    'Set {name} API Key': 'Ustaw klucz API {name}',
    'Enter your {name} API Key to enable source verification:':
        'Wpisz swój klucz API {name}, aby włączyć weryfikację źródeł:',
    'Estimated time: ~{minutes} minutes.\n\nContinue?':
        'Szacowany czas: ok. {minutes} min.\n\nKontynuować?',
    'Estimated time: ~{minutes} minute.\n\nContinue?':
        'Szacowany czas: ok. {minutes} min.\n\nKontynuować?',

    // Generated result comments
    'No URL found in reference': 'Nie znaleziono adresu URL w przypisie',
    'None of the grouped sources could be retrieved.':
        'Nie udało się pobrać żadnego ze źródeł w grupie.',
    'Could not fetch source content': 'Nie udało się pobrać treści źródła',

    // Exported reports (wikitext + plain text)
    'Citation verification report': 'Raport weryfikacji przypisów',
    'This is an experimental check of the article sources by [[User:Alaexis/AI_Source_Verification|Source Verifier]]. Treat it with caution, be aware of its [[User:Alaexis/AI_Source_Verification#Limitations|limitations]] and feel free to leave feedback at [[User_talk:Alaexis/AI_Source_Verification|the talk page]].':
        'To eksperymentalne sprawdzenie źródeł artykułu wykonane przez [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]]. Należy traktować je ostrożnie, pamiętając o jego [[:en:User:Alaexis/AI_Source_Verification#Limitations|ograniczeniach]]. Uwagi można zostawić na [[:en:User_talk:Alaexis/AI_Source_Verification|stronie dyskusji]].',
    'Revision checked: ': 'Sprawdzona wersja: ',
    '! # !! Claim !! Verdict !! Source !! Quote !! Comments':
        '! # !! Stwierdzenie !! Ocena !! Źródło !! Cytat !! Komentarz',
    '{{tick}} Supported': '✓ Potwierdzone',
    '{{bang}} Partially supported': '⚠ Częściowo potwierdzone',
    '{{cross}} Not supported': '✗ Niepotwierdzone',
    '{{hmmm}} Source unavailable': '? Źródło niedostępne',
    "''(Combined sources are long, only partially checked.)''":
        "''(Połączone źródła są długie, sprawdzono je tylko częściowo.)''",
    "''(Source is long, only partially checked.)''":
        "''(Źródło jest długie, sprawdzono je tylko częściowo.)''",
    '(combined)': '(łącznie)',
    // Link text for the source column of the wikitext table: [url source]
    'source': 'źródło',
    // {claims} is one of the phrases below, in the genitive after "spośród",
    // where one plural form serves every number.
    "'''Summary:''' {supported} supported, {partial} partially supported, {notSupported} not supported, {unavailable} source unavailable out of {claims}.":
        "'''Podsumowanie:''' potwierdzone: {supported}, częściowo potwierdzone: {partial}, niepotwierdzone: {notSupported}, źródło niedostępne: {unavailable} – spośród {claims}.",
    'Not checked: {count} (claim too short, or the check failed).': 'Nie sprawdzono: {count} (zbyt krótkie stwierdzenie lub nieudane sprawdzenie).',
    '{count} citations': '{count} przypisów',
    '{count} citation': '{count} przypisu',
    '{claims} claims ({citations} citations)': '{claims} stwierdzeń ({citations} przypisów)',
    '{claims} claim ({citations} citations)': '{claims} stwierdzenia ({citations} przypisów)',
    // {model} below follows "przy użyciu", so these are in the genitive.
    'a PublicAI-hosted open-source LLM': 'otwartoźródłowego modelu językowego udostępnianego przez PublicAI',
    'a HuggingFace-hosted open-source LLM ({model})':
        'otwartoźródłowego modelu językowego ({model}) udostępnianego przez HuggingFace',
    'a Wikimedia Lift Wing-hosted open-source LLM ({model})':
        'otwartoźródłowego modelu językowego ({model}) udostępnianego przez Wikimedia Lift Wing',
    'Generated by [[User:Alaexis/AI_Source_Verification|Source Verifier]] {version} using {model} on ~~~~~.':
        'Wygenerowano narzędziem [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]] {version} przy użyciu {model}, ~~~~~.',
    ' Tokens used: {input} input, {output} output.':
        ' Użyte tokeny: wejściowe {input}, wyjściowe {output}.',
    'Citation Verification Report: {title}': 'Raport weryfikacji przypisów: {title}',
    'Provider: {name}': 'Dostawca: {name}',
    'Revision: {rev}': 'Wersja: {rev}',
    'Claim: {text}': 'Stwierdzenie: {text}',
    'Sources: {urls}': 'Źródła: {urls}',
    'Source: {url}': 'Źródło: {url}',
    'Quote: "{text}"': 'Cytat: „{text}”',
    'Comments: {text}': 'Komentarz: {text}',
    'From the source': 'Ze źródła',
    'Note: Combined sources are long, only partially checked.':
        'Uwaga: połączone źródła są długie, sprawdzono je tylko częściowo.',
    'Note: Source is long, only partially checked.':
        'Uwaga: źródło jest długie, sprawdzono je tylko częściowo.',
    'Tokens used: {input} input, {output} output':
        'Użyte tokeny: wejściowe {input}, wyjściowe {output}',
    // Sidebar chrome and the state-driven panel
    'Settings': 'Ustawienia',
    'Done': 'Gotowe',
    'Open settings': 'Otwórz ustawienia',
    'Upload PDF': 'Prześlij PDF',
    'or paste the text below': 'lub wklej tekst poniżej',
    'Click any citation number in the article to check whether its source actually supports the claim.':
        'Kliknij dowolny numer przypisu w artykule, aby sprawdzić, czy źródło rzeczywiście potwierdza stwierdzenie.',
    'Ready · free, no setup needed': 'Gotowe · bezpłatnie, bez konfiguracji',
    'Ready · using your API key': 'Gotowe · używany jest Twój klucz API',
    'Add an API key in settings to start':
        'Dodaj klucz API w ustawieniach, aby zacząć',
    'Checking citations…': 'Sprawdzanie przypisów…',
    'Model: {model}': 'Model: {model}',
    // Verdict framing: the assessment is attributed, and each verdict says
    // what the editor should do next.
    'AI assessment': 'Ocena AI',
    'Read the source before changing the article — this is a machine reading, not a fact.':
        'Przeczytaj źródło przed zmianą artykułu — to odczyt maszynowy, a nie fakt.',
    'Spot-check the source yourself — this is a machine reading, not a fact.':
        'Sprawdź źródło samodzielnie — to odczyt maszynowy, a nie fakt.',
    'The tool could not read this source. Try pasting the text or uploading a PDF.':
        'Narzędzie nie mogło odczytać tego źródła. Spróbuj wkleić tekst lub przesłać PDF.',
    'How accurate is this?': 'Jak dokładne są te oceny?',
    'Measured against 186 human-labelled citations, a "not supported" flag was confirmed by a reviewer roughly two thirds of the time. Treat every verdict as a reason to read the source, not as a conclusion.':
        'W porównaniu ze 186 przypisami ocenionymi przez ludzi ocena „niepotwierdzone” została potwierdzona przez recenzenta mniej więcej w dwóch trzecich przypadków. Każdą ocenę traktuj jako powód do przeczytania źródła, a nie jako wniosek.',

    // Status strip
    'Could not extract claim text': 'Nie udało się wyodrębnić tekstu stwierdzenia',
    'Skipped (claim too short to check)': 'Pominięto (stwierdzenie zbyt krótkie do sprawdzenia)',
    'Skipped: the text before this citation ("{claim}") is too short to check as a claim.':
        'Pominięto: tekst przed tym przypisem („{claim}”) jest zbyt krótki, by sprawdzić go jako stwierdzenie.',
    'The text before this citation is too short to check as a claim.':
        'Tekst przed tym przypisem jest zbyt krótki, by sprawdzić go jako stwierdzenie.',
    'No URL found in reference. Please paste the source text below.':
        'Nie znaleziono adresu URL w przypisie. Wklej tekst źródła poniżej.',
    'Google Books sources cannot be fetched. Please paste the source text below.':
        'Nie można pobrać źródeł z Google Books. Wklej tekst źródła poniżej.',
    'Fetching source content...': 'Pobieranie treści źródła…',
    'Could not fetch source{status}{reason}. Please paste the source text below.':
        'Nie udało się pobrać źródła{status}{reason}. Wklej tekst źródła poniżej.',
    'Source fetched. Ready to verify.': 'Pobrano źródło. Gotowe do weryfikacji.',
    'Ready to verify claim against source': 'Gotowe do sprawdzenia stwierdzenia ze źródłem',
    'Error: {message}': 'Błąd: {message}',
    'Please enter some source text': 'Wpisz tekst źródła',
    'Source text loaded (trimmed to {count} characters). Ready to verify.':
        'Wczytano tekst źródła (skrócony do {count} znaków). Gotowe do weryfikacji.',
    'Source text loaded. Ready to verify.': 'Wczytano tekst źródła. Gotowe do weryfikacji.',
    'Cancelled': 'Anulowano',
    'Please choose a PDF file.': 'Wybierz plik PDF.',
    'Reading {name}…': 'Odczytywanie {name}…',
    'This PDF has no selectable text (it looks scanned). Please paste the relevant passage instead.':
        'Ten PDF nie zawiera tekstu, który można zaznaczyć (wygląda na skan). Wklej zamiast tego odpowiedni fragment.',
    'Loaded text from {name}. Ready to verify.': 'Wczytano tekst z {name}. Gotowe do weryfikacji.',
    'Could not read that PDF: {message}. Try pasting the text instead.':
        'Nie udało się odczytać tego PDF: {message}. Spróbuj zamiast tego wkleić tekst.',
    'Switched to {name}': 'Przełączono na {name}',
    'Paste replacement source text below, then click Load Text.':
        'Wklej poniżej nowy tekst źródła, a następnie kliknij „Wczytaj tekst”.',
    'This provider does not require an API key.': 'Ten dostawca nie wymaga klucza API.',
    'API key set successfully!': 'Ustawiono klucz API!',
    'This provider does not use a stored API key.': 'Ten dostawca nie korzysta z zapisanego klucza API.',
    'API key removed successfully!': 'Usunięto klucz API!',
    'Missing API key (for this provider), claim, or source content':
        'Brak klucza API (dla tego dostawcy), stwierdzenia lub treści źródła',
    'Verifying claim against source...': 'Sprawdzanie stwierdzenia ze źródłem…',
    'Verification complete!': 'Weryfikacja zakończona!',

    // Pre-filled wiki edit summary
    'source does not support claim (checked with [[User:Alaexis/AI_Source_Verification|Source Verifier]])':
        'źródło nie potwierdza stwierdzenia (sprawdzono narzędziem [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]])',
    // Saved reports (core/saved-reports.js): the main view's list
    'Previous reports': 'Wcześniejsze raporty',
    'Saved in this browser only. Nothing is stored on the wiki.': 'Zapisane tylko w tej przeglądarce. Nic nie jest zapisywane na wiki.',
    '{time} · this revision': '{time} · ta wersja',
    '{time} · revision {rev}': '{time} · wersja {rev}',
    '{count} citation checked, {flagged} flagged': 'Sprawdzono {count} przypis, oznaczone: {flagged}',
    '{count} citations checked, {flagged} flagged': 'Sprawdzone przypisy: {count}, oznaczone: {flagged}',
    '{done} of {total} citations checked, {flagged} flagged': 'Sprawdzono {done} z {total} przypisów, oznaczone: {flagged}',
    'Interrupted': 'Przerwane',
    'In progress in another tab': 'Trwa w innej karcie',
    'Interrupted after {done} of {total} citation': 'Przerwano po {done} z {total} przypisu',
    'Interrupted after {done} of {total} citations': 'Przerwano po {done} z {total} przypisów',
    'This report could not be saved in the browser.': 'Nie udało się zapisać tego raportu w przeglądarce.',
};

// Persian (Farsi), right-to-left. Persian verbs carry no grammatical gender
// (unlike Hebrew), so the register split here follows convention rather than
// any ambiguity to avoid: action labels (buttons, menu items) use the bare
// verb stem with no personal ending — the standard form across Persian
// software ("ذخیره" Save, "لغو" Cancel) — while sentences of running prose use
// the polite plural imperative ("…کلیک کنید") already standard in fa.wikipedia's
// own interface, rather than an invented impersonal construction. "Verify" is
// rendered as "راستی‌آزمایی" throughout — the term Persian fact-checking outlets
// use for this exact action — reserved for the tool's primary action, with
// "بررسی" (check/examine) for the secondary checks (lead, uncited text,
// severity, knowledge). Numerals inside prose are kept as Western digits, as
// every other table here does, so a `{count}`/`{num}` substitution never sits
// next to a mismatched digit style.
const FA_MESSAGES = {
    // Sidebar structure
    'Selected Claim': 'ادعای انتخاب‌شده',
    'Click on a reference number [1] next to a claim to verify it against its source.':
        'برای راستی‌آزمایی یک ادعا در برابر منبعش، روی شمارهٔ ارجاع [۱] کنار آن کلیک کنید.',
    'Source Content': 'محتوای منبع',
    'No source loaded yet.': 'هنوز منبعی بارگیری نشده است.',
    'Verification Result': 'نتیجهٔ راستی‌آزمایی',

    // Buttons and inputs
    'Close': 'بستن',
    'Set API Key': 'تنظیم کلید واسط برنامه‌نویسی کاربردی',
    'Verify Claim': 'راستی‌آزمایی ادعا',
    'Verifying...': 'در حال راستی‌آزمایی…',
    'Change Key': 'تغییر کلید',
    'Remove API Key': 'حذف کلید واسط برنامه‌نویسی کاربردی',
    'Paste the source text here...': 'متن منبع را اینجا بچسبانید…',
    'Load Text': 'بارگیری متن',
    'Cancel': 'انصراف',
    'Paste source text manually': 'چسباندن دستی متن منبع',
    'Replace the fetched source content with text you paste in (e.g., the full article from The Wikipedia Library)':
        'محتوای دریافت‌شدهٔ منبع را با متنی که می‌چسبانید جایگزین کنید (مثلاً متن کامل مقاله از کتابخانهٔ ویکی‌پدیا)',
    'Verify All Citations': 'راستی‌آزمایی همهٔ ارجاع‌ها',
    'Stop': 'توقف',
    'Back to Report': 'بازگشت به گزارش',
    'Save': 'ذخیره',
    'Give feedback': 'ارسال بازخورد',

    // Feedback controls
    'Was this right?': 'این نتیجه درست بود؟',
    'Yes': 'بله',
    'No': 'خیر',
    'This verdict looks right': 'این نتیجه درست به نظر می‌رسد',
    'This verdict looks wrong': 'این نتیجه نادرست به نظر می‌رسد',
    'What should it have been?': 'نتیجهٔ درست چه بود؟',
    'Thanks — recorded.': 'سپاسگزاریم — ثبت شد.',
    'Could not record that, sorry.': 'متأسفانه این مورد ثبت نشد.',
    'Comment': 'نظر',
    'Edit Section': 'ویرایش بخش',

    // Provider info
    '✓ Using your {name} API key': '✓ استفاده از کلید واسط برنامه‌نویسی کاربردی شخصی {name}',
    '✓ Free to use. Optional: ': '✓ استفادهٔ رایگان. اختیاری: ',
    'add your {name} API key': 'افزودن کلید واسط برنامه‌نویسی کاربردی {name}',
    '✓ Free to use': '✓ استفادهٔ رایگان',
    'API key configured for {name}': 'کلید واسط برنامه‌نویسی کاربردی برای {name} تنظیم شده است',
    'API key required for {name}': 'برای {name} کلید واسط برنامه‌نویسی کاربردی لازم است',
    'Results are logged for research. Your username is not recorded.':
        'نتیجه‌ها برای پژوهش ثبت می‌شوند. نام کاربری شما ثبت نمی‌شود.',
    'Claim scope': 'گستردهٔ ادعا',
    'Full claim': 'ادعای کامل',
    'Last sentence only': 'فقط جملهٔ آخر',
    '"Last sentence only" avoids flagging a multi-sentence claim as unsupported just because an earlier sentence lacks a citation.':
        '«فقط جملهٔ آخر» از علامت‌گذاری ادعای چندجمله‌ای به‌عنوان تأییدنشده، صرفاً به این دلیل که جمله‌ای پیش از آن ارجاع ندارد، خودداری می‌کند.',
    'Rank problems by severity': 'رتبه‌بندی مشکلات بر اساس شدت',
    // Lead check (core/lead-check.js)
    'Verify All also checks each sentence of the lead against the rest of the article, since a lead statement may be sourced in the body instead. A lead citation found to support only part of its claim is then set aside rather than counted as a problem. A few extra model calls per article.':
        '«راستی‌آزمایی همه» هر جملهٔ مقدمه را نیز در برابر باقی مقاله بررسی می‌کند، زیرا ممکن است ادعای مقدمه در متن اصلی مقاله منبع‌دهی شده باشد. ارجاعی در مقدمه که فقط بخشی از ادعای خود را تأیید کند، در این صورت کنار گذاشته می‌شود و به‌عنوان مشکل شمرده نمی‌شود. این کار چند درخواست مدل اضافی برای هر مقاله دارد.',
    'Check the lead against the body':
        'بررسی مقدمه در برابر متن اصلی',
    'This citation is in the lead, where a statement can be supported by the article body instead of its own citation. This verdict may only mean the source backs part of the sentence. Verify All Citations also checks the lead against the body.':
        'این ارجاع در مقدمه است، جایی که ممکن است یک ادعا به‌جای ارجاع خودش، توسط متن اصلی مقاله تأیید شده باشد. این نتیجه ممکن است فقط به این معنا باشد که منبع بخشی از جمله را تأیید می‌کند. «راستی‌آزمایی همهٔ ارجاع‌ها» مقدمه را نیز در برابر متن اصلی بررسی می‌کند.',
    'Set aside: lead':
        'کنار گذاشته‌شده: مقدمه',
    'In the lead, a statement can be supported by the article body instead of its own citation, so a lead citation that backs only part of its claim, or none of it, is not counted as a problem. The lead check above covers what the body says. These are worth a look when the claim is contentious.':
        'در مقدمه، ممکن است یک ادعا به‌جای ارجاع خودش توسط متن اصلی مقاله تأیید شده باشد؛ بنابراین ارجاعی در مقدمه که فقط بخشی از ادعای خود، یا هیچ‌چیز از آن را تأیید کند، به‌عنوان مشکل شمرده نمی‌شود. بررسی مقدمهٔ بالا نشان می‌دهد متن اصلی چه می‌گوید. اگر ادعا مناقشه‌برانگیز باشد، این موارد ارزش نگاهی دوباره را دارند.',
    '{covered} of {total} lead sentences are covered in the body.':
        '{covered} از {total} جملهٔ مقدمه در متن اصلی پوشش داده شده است.',
    'The body is long, so only the sections closest to the lead were sent. A sentence reported as not covered may be in a section that was left out.':
        'متن اصلی طولانی است، بنابراین فقط بخش‌های نزدیک‌تر به مقدمه ارسال شدند. جمله‌ای که «پوشش‌نیافته» گزارش شده، ممکن است در بخشی باشد که ارسال نشده است.',
    'Covered in the body ({count})':
        'پوشش‌یافته در متن اصلی ({count})',
    'Lead vs body':
        'مقدمه در برابر متن اصلی',
    'Contradicts the body':
        'در تناقض با متن اصلی',
    'Not covered in the body':
        'پوشش‌نیافته در متن اصلی',
    'From the body':
        'از متن اصلی',
    'Section: {section}':
        'بخش: {section}',
    'Checking the lead against the body':
        'در حال بررسی مقدمه در برابر متن اصلی',
    '! Lead sentence !! Finding !! Quote from the body !! Comments':
        '! جملهٔ مقدمه !! یافته !! نقل‌قول از متن اصلی !! نظرها',
    'Lead sentence: {text}':
        'جملهٔ مقدمه: {text}',
    'This article has no body to check the lead against.':
        'این مقاله بخش متن اصلی ندارد که مقدمه در برابر آن بررسی شود.',
    '{count} lead citation set aside':
        '{count} ارجاع مقدمه کنار گذاشته شد',
    '{count} lead citations set aside':
        '{count} ارجاع مقدمه کنار گذاشته شدند',
    'Citations':
        'ارجاع‌ها',
    'Details':
        'جزئیات',
    'Edit section':
        'ویرایش بخش',
    'Back':
        'بازگشت',
    'Copy report':
        'رونوشت از گزارش',
    'Wikitext':
        'ویکی‌متن',
    'Plain text':
        'متن ساده',
    '{count} hidden by filter':
        '{count} با پالایه پنهان شد',
    'runs after the citations':
        'پس از ارجاع‌ها اجرا می‌شود',
    'checking, {done} of {total}':
        'در حال بررسی، {done} از {total}',
    '{covered} of {total} sentences covered':
        '{covered} از {total} جمله پوشش داده شده',
    'not checked (stopped)':
        'بررسی‌نشده (متوقف شد)',
    '{count} lead sentence could not be checked.':
        '{count} جملهٔ مقدمه بررسی نشد.',
    '{count} lead sentences could not be checked.':
        '{count} جملهٔ مقدمه بررسی نشدند.',
    '{count} lead citation was set aside: its source backs only part of its claim, which in the lead the body may cover.':
        '{count} ارجاع مقدمه کنار گذاشته شد: منبع آن فقط بخشی از ادعای خود را تأیید می‌کند، که ممکن است در مقدمه بقیهٔ آن توسط متن اصلی پوشش داده شود.',
    '{count} lead citations were set aside: their sources back only part of their claims, which in the lead the body may cover.':
        '{count} ارجاع مقدمه کنار گذاشته شدند: منبع‌های آن‌ها فقط بخشی از ادعاهای خود را تأیید می‌کنند، که ممکن است در مقدمه بقیهٔ آن توسط متن اصلی پوشش داده شود.',
    // Uncited-text check (core/uncited-check.js)
    'Check uncited text against general knowledge':
        'بررسی متن بدون ارجاع در برابر دانش عمومی',
    'With a free provider this check runs on {model}; with a provider that uses an API key of its own, on that provider\'s model.':
        'با یک سرویس‌دهندهٔ رایگان، این بررسی روی {model} اجرا می‌شود؛ با سرویس‌دهنده‌ای که کلید API خود را دارد، روی مدل همان سرویس‌دهنده.',
    'Verify All also checks the sentences that have no citation against the model\'s general knowledge, and lists up to three that look wrong, so a source can be found for them. The model can be wrong about a correct sentence, so this is a prompt to look, not a finding. A few extra model calls per article.':
        '«راستی‌آزمایی همه» جمله‌هایی را که ارجاع ندارند نیز در برابر دانش عمومی مدل بررسی می‌کند و تا سه جملهٔ نادرست‌به‌نظررسیده را فهرست می‌کند تا برایشان منبعی پیدا شود. مدل می‌تواند دربارهٔ جمله‌ای درست اشتباه کند، پس این یک دعوت به بررسی است، نه یک یافتهٔ قطعی. این کار چند درخواست مدل اضافی برای هر مقاله دارد.',
    'Uncited text':
        'متن بدون ارجاع',
    '{count} of {total} sentences may be wrong':
        '{count} از {total} جمله ممکن است نادرست باشد',
    'nothing found in {total} sentences':
        'چیزی در {total} جمله یافت نشد',
    'no uncited sentences to check':
        'جمله‌ای بدون ارجاع برای بررسی نیست',
    'could not read the article text':
        'متن مقاله خوانده نشد',
    'nothing found in {checked} of {total} sentences':
        'چیزی در {checked} از {total} جمله یافت نشد',
    'Checked with {model}, against its general knowledge rather than a source. A finding is a reason to look for a source before changing anything.':
        'با {model} بررسی شد، بر اساس دانش عمومی آن و نه یک منبع. یافتن یک مورد دلیلی برای جستجوی منبع پیش از هر تغییری است.',
    'Only the first {count} of {total} sentences with no citation were checked.':
        'فقط {count} جملهٔ اول از {total} جملهٔ بدون ارجاع بررسی شد.',
    'Stopped after {done} of {total} sentences.':
        'پس از {done} از {total} جمله متوقف شد.',
    '{count} sentence with no citation could not be checked.':
        '{count} جملهٔ بدون ارجاع بررسی نشد.',
    '{count} sentences with no citation could not be checked.':
        '{count} جملهٔ بدون ارجاع بررسی نشدند.',
    'Doubted: “{text}”':
        'مورد تردید: «{text}»',
    'No citation, may be wrong':
        'بدون ارجاع، ممکن است نادرست باشد',
    'Run only this check on this article':
        'فقط این بررسی را روی این مقاله اجرا کن',
    'A check is already running.':
        'بررسی‌ای از پیش در حال اجراست.',
    'Paragraphs read: {paragraphs}; sentences: {sentences} ({cited} with a citation, {uncited} without).':
        'پاراگراف‌های خوانده‌شده: {paragraphs}؛ جمله‌ها: {sentences} ({cited} با ارجاع، {uncited} بدون ارجاع).',
    'Left out: {short} too short, {leadIns} introducing a list or quotation.':
        'کنار گذاشته‌شده: {short} خیلی کوتاه، {leadIns} معرفی‌کنندهٔ فهرست یا نقل‌قول.',
    'Model calls: {calls} ({failed} failed); sentences flagged: {flagged}, shown: {shown}.':
        'درخواست‌های مدل: {calls} ({failed} ناموفق)؛ جمله‌های علامت‌گذاری‌شده: {flagged}، نمایش‌داده‌شده: {shown}.',
    'Sentences checked ({count})':
        'جمله‌های بررسی‌شده ({count})',
    'Checking uncited text':
        'در حال بررسی متن بدون ارجاع',
    'Check flagged citations against general knowledge':
        'بررسی ارجاع‌های علامت‌گذاری‌شده در برابر دانش عمومی',
    'Verify All also asks the model, without showing it the source, whether it has a reason to believe each flagged claim is wrong. Those it doubts get a small "?", with its reason in the details, and come first among equally serious problems under "Most serious first". The others are left as they are: not being doubted does not make a claim true. A few extra model calls per article.':
        '«راستی‌آزمایی همه» از مدل نیز می‌پرسد — بدون نشان دادن منبع به آن — که آیا دلیلی دارد فکر کند هر ادعای علامت‌گذاری‌شده نادرست است. مواردی که مدل به آن‌ها تردید دارد یک علامت «؟» کوچک می‌گیرند، با دلیل آن در جزئیات، و در ترتیب «جدی‌ترین‌ها اول» در میان مشکلات هم‌شدت، اول می‌آیند. بقیه همان‌طور که هستند باقی می‌مانند: نبودِ تردید، ادعا را درست نمی‌کند. این کار چند درخواست مدل اضافی برای هر مقاله دارد.',
    'Checking flagged claims against general knowledge':
        'در حال بررسی ادعاهای علامت‌گذاری‌شده در برابر دانش عمومی',
    'Without reading the source, the model believes: {comment}':
        'بدون خواندن منبع، مدل بر این باور است: {comment}',
    'Without reading the source, the model doubts this claim':
        'بدون خواندن منبع، مدل به این ادعا تردید دارد',
    'Runs one more check on each flagged citation to tell a contradicted key fact from a missing minor detail. Costs one extra model call per flagged citation.':
        'یک بررسی دیگر روی هر ارجاع علامت‌گذاری‌شده اجرا می‌کند تا یک واقعیت کلیدی متناقض را از یک جزئیات کوچک غایب تشخیص دهد. برای هر ارجاع علامت‌گذاری‌شده یک درخواست مدل اضافی هزینه دارد.',
    'Checking severity…': 'در حال ارزیابی شدت…',
    'Checking severity of [{num}]': 'در حال ارزیابی شدت [{num}]',
    'Severity': 'شدت',
    'Key fact contradicted': 'واقعیت کلیدی متناقض است',
    'Detail contradicted': 'جزئیات متناقض است',
    'Key fact not in source': 'واقعیت کلیدی در منبع نیست',
    'Only a minor detail missing': 'فقط یک جزئیات کوچک غایب است',
    'Unclear: source only partly read': 'نامشخص: منبع فقط تا حدی خوانده شد',
    'Unclear: not every cited source was read': 'نامشخص: همهٔ منبع‌های ارجاع‌شده خوانده نشدند',
    'Second check found it supported': 'بررسی دوم آن را تأییدشده یافت',
    'Not ranked': 'رتبه‌بندی‌نشده',
    'Contradicted': 'متناقض',
    'Not in source': 'در منبع نیست',
    '(minor)': '(کوچک)',
    'Order': 'ترتیب',
    'Article order': 'ترتیب مقاله',
    'Most serious first': 'جدی‌ترین‌ها اول',

    // Verifier tab + first-run notification
    'Verify': 'راستی‌آزمایی',
    'Verify claims against sources': 'راستی‌آزمایی ادعاها در برابر منبع‌ها',
    'Source Verifier': 'راستی‌آزمایی منابع',
    'Source Verifier installed — click the ': 'راستی‌آزمایی منابع نصب شد — روی زبانهٔ ',
    ' tab to get started.': ' کلیک کنید تا شروع کنید.',

    // Source display
    '✓ PDF content extracted{pageInfo}': '✓ محتوای PDF استخراج شد{pageInfo}',
    ' (page {page} of {total})': ' (صفحهٔ {page} از {total})',
    ' ({pages} pages)': ' ({pages} صفحه)',
    '✓ Content fetched successfully': '✓ محتوا با موفقیت دریافت شد',
    'Content will be fetched by AI during verification.':
        'محتوا در زمان راستی‌آزمایی توسط هوش مصنوعی دریافت خواهد شد.',
    '⚠ The source is long and can only be checked partially.':
        '⚠ منبع طولانی است و فقط می‌توان بخشی از آن را بررسی کرد.',
    'Source URL:': 'نشانی منبع:',
    'No URL found. Please paste the source text below:':
        'نشانی‌ای یافت نشد. لطفاً متن منبع را در زیر بچسبانید:',
    'Manual Source Text:': 'متن منبع (دستی):',
    'No source loaded.': 'منبعی بارگیری نشده است.',
    'Click "Verify Claim" to verify the selected claim against the source.':
        'برای راستی‌آزمایی ادعای انتخاب‌شده در برابر منبع، روی «راستی‌آزمایی ادعا» کلیک کنید.',
    'Part of a group of {count} citations: {numbers}':
        'بخشی از گروهی با {count} ارجاع: {numbers}',

    // Verdicts (full, shown for a single verification)
    'SUPPORTED': 'تأییدشده',
    'PARTIALLY SUPPORTED': 'تاحدی تأییدشده',
    'NOT SUPPORTED': 'تأییدنشده',
    'SOURCE UNAVAILABLE': 'منبع غیرقابل‌دسترس',
    'ERROR': 'خطا',
    // Verdicts (short, shown on report cards/chips)
    'Supported': 'تأییدشده',
    'Partial': 'تاحدی',
    'Not Supported': 'تأییدنشده',
    'Unavailable': 'غیرقابل‌دسترس',
    // Reason tag on a 'not supported' verdict
    'Contradiction': 'تناقض',
    'Omission': 'حذف',

    // Report progress
    'Checking citation [{num}]': 'در حال بررسی ارجاع [{num}]',
    'Fetching source for [{num}]': 'در حال دریافت منبع برای [{num}]',
    'Verifying citation [{num}]': 'در حال راستی‌آزمایی ارجاع [{num}]',
    'Rate limited, retrying in {secs}s...':
        'محدودیت نرخ درخواست؛ تلاش دوباره تا {secs} ثانیهٔ دیگر…',
    'Checking combined sources {token}': 'در حال بررسی منبع‌های ترکیبی {token}',
    'Cancelled after {done} of {total} citations': 'پس از {done} از {total} ارجاع لغو شد',
    'Cancelled after {done} of {total} citation': 'پس از {done} از {total} ارجاع لغو شد',
    ' · ~{duration} remaining': ' · ~{duration} باقی‌مانده',
    '{s}s': '{s} ثانیه',
    '{m}m {s}s': '{m} دقیقه و {s} ثانیه',

    // Report summary
    'supported': 'تأییدشده',
    'partial': 'تاحدی',
    'not supported': 'تأییدنشده',
    'unavailable': 'غیرقابل‌دسترس',
    'errors': 'خطاها',
    'skipped': 'ردشده',
    'Skipped': 'ردشده',
    'Show {label} citations': 'نمایش ارجاع‌های «{label}»',
    'Hide {label} citations': 'پنهان‌کردن ارجاع‌های «{label}»',
    '{count} citations checked': '{count} ارجاع بررسی شد',
    '{count} citation checked': '{count} ارجاع بررسی شد',
    '{citations} citations across {claims} claims':
        '{citations} ارجاع در {claims} ادعا',
    '{citations} citations across {claims} claim':
        '{citations} ارجاع در {claims} ادعا',
    ' · {input} input + {output} output tokens':
        ' · {input} توکن ورودی + {output} توکن خروجی',
    'Revision: ': 'نسخه: ',

    // Report cards / groups
    '⚠ Source is long, only partially checked.':
        '⚠ منبع طولانی است، فقط بخشی بررسی شد.',
    '⚠ Combined sources are long, only partially checked.':
        '⚠ منبع‌های ترکیبی طولانی‌اند، فقط بخشی بررسی شد.',
    'Checking combined sources…': 'در حال بررسی منبع‌های ترکیبی…',
    'All citations are hidden by the current filters. Click a filter above to show them.':
        'همهٔ ارجاع‌ها با پالایه‌های فعلی پنهان شده‌اند. برای نمایش آن‌ها روی یکی از پالایه‌های بالا کلیک کنید.',

    // Notifications / dialogs
    'Report copied to clipboard!': 'گزارش در کلیپ‌بورد رونوشت شد!',
    'No citations found on this page.': 'ارجاعی در این صفحه یافت نشد.',
    'Are you sure you want to remove the stored API key?':
        'آیا مطمئنید می‌خواهید کلید API ذخیره‌شده را حذف کنید؟',
    'Enter your {name} API Key...': 'کلید API {name} خود را وارد کنید…',
    'Set {name} API Key': 'تنظیم کلید API {name}',
    'Enter your {name} API Key to enable source verification:':
        'برای فعال‌کردن راستی‌آزمایی منبع، کلید API {name} خود را وارد کنید:',
    'Estimated time: ~{minutes} minutes.\n\nContinue?':
        'زمان تخمینی: ~{minutes} دقیقه.\n\nادامه می‌دهید؟',
    'Estimated time: ~{minutes} minute.\n\nContinue?':
        'زمان تخمینی: ~{minutes} دقیقه.\n\nادامه می‌دهید؟',

    // Generated result comments
    'No URL found in reference': 'نشانی‌ای در ارجاع یافت نشد',
    'None of the grouped sources could be retrieved.':
        'هیچ‌یک از منبع‌های گروه‌شده دریافت نشد.',
    'Could not fetch source content': 'محتوای منبع دریافت نشد',

    // Exported reports (wikitext + plain text)
    'Citation verification report': 'گزارش راستی‌آزمایی ارجاع‌ها',
    'This is an experimental check of the article sources by [[User:Alaexis/AI_Source_Verification|Source Verifier]]. Treat it with caution, be aware of its [[User:Alaexis/AI_Source_Verification#Limitations|limitations]] and feel free to leave feedback at [[User_talk:Alaexis/AI_Source_Verification|the talk page]].':
        'این یک بررسی آزمایشی از منبع‌های مقاله توسط [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]] است. با احتیاط به آن نگاه کنید، از [[:en:User:Alaexis/AI_Source_Verification#Limitations|محدودیت‌های]] آن آگاه باشید و در صورت تمایل بازخورد خود را در [[:en:User_talk:Alaexis/AI_Source_Verification|صفحهٔ بحث]] بنویسید.',
    'Revision checked: ': 'نسخهٔ بررسی‌شده: ',
    '! # !! Claim !! Verdict !! Source !! Quote !! Comments':
        '! # !! ادعا !! نتیجه !! منبع !! نقل‌قول !! نظرها',
    '{{tick}} Supported': '{{tick}} تأییدشده',
    '{{bang}} Partially supported': '{{bang}} تاحدی تأییدشده',
    '{{cross}} Not supported': '{{cross}} تأییدنشده',
    '{{hmmm}} Source unavailable': '{{hmmm}} منبع غیرقابل‌دسترس',
    "''(Combined sources are long, only partially checked.)''":
        "''(منبع‌های ترکیبی طولانی‌اند، فقط بخشی بررسی شد.)''",
    "''(Source is long, only partially checked.)''":
        "''(منبع طولانی است، فقط بخشی بررسی شد.)''",
    '(combined)': '(ترکیبی)',
    // Link text for the source column of the wikitext table: [url source]
    'source': 'منبع',
    "'''Summary:''' {supported} supported, {partial} partially supported, {notSupported} not supported, {unavailable} source unavailable out of {claims}.":
        "'''خلاصه:''' از {claims}؛ {supported} تأییدشده، {partial} تاحدی تأییدشده، {notSupported} تأییدنشده، {unavailable} منبع غیرقابل‌دسترس.",
    '{count} citations': '{count} ارجاع',
    '{count} citation': '{count} ارجاع',
    '{claims} claims ({citations} citations)': '{claims} ادعا ({citations} ارجاع)',
    '{claims} claim ({citations} citations)': '{claims} ادعا ({citations} ارجاع)',
    'a PublicAI-hosted open-source LLM': 'یک مدل زبانی متن‌باز میزبانی‌شده توسط PublicAI',
    'a HuggingFace-hosted open-source LLM ({model})':
        'یک مدل زبانی متن‌باز میزبانی‌شده توسط HuggingFace ({model})',
    'a Wikimedia Lift Wing-hosted open-source LLM ({model})':
        'یک مدل زبانی متن‌باز میزبانی‌شده توسط Wikimedia Lift Wing ({model})',
    ' Tokens used: {input} input, {output} output.':
        ' توکن‌های استفاده‌شده: {input} ورودی، {output} خروجی.',
    'Citation Verification Report: {title}': 'گزارش راستی‌آزمایی ارجاع‌ها: {title}',
    'Provider: {name}': 'سرویس‌دهنده: {name}',
    'Revision: {rev}': 'نسخه: {rev}',
    'Claim: {text}': 'ادعا: {text}',
    'Sources: {urls}': 'منبع‌ها: {urls}',
    'Source: {url}': 'منبع: {url}',
    'Quote: "{text}"': 'نقل‌قول: «{text}»',
    'Comments: {text}': 'نظرها: {text}',
    'From the source': 'از منبع',
    'Note: Combined sources are long, only partially checked.':
        'توجه: منبع‌های ترکیبی طولانی‌اند، فقط بخشی بررسی شد.',
    'Note: Source is long, only partially checked.':
        'توجه: منبع طولانی است، فقط بخشی بررسی شد.',
    'Tokens used: {input} input, {output} output':
        'توکن‌های استفاده‌شده: {input} ورودی، {output} خروجی',
    // Sidebar chrome and the state-driven panel
    'Settings': 'تنظیمات',
    'Done': 'انجام شد',
    'Open settings': 'بازکردن تنظیمات',
    'Upload PDF': 'بارگذاری PDF',
    'or paste the text below': 'یا متن را در زیر بچسبانید',
    'Click any citation number in the article to check whether its source actually supports the claim.':
        'برای بررسی اینکه آیا منبع واقعاً ادعا را تأیید می‌کند یا نه، روی هر شمارهٔ ارجاع در مقاله کلیک کنید.',
    'Ready · free, no setup needed': 'آماده · رایگان، بدون نیاز به تنظیم',
    'Ready · using your API key': 'آماده · با استفاده از کلید API شما',
    'Add an API key in settings to start':
        'برای شروع، یک کلید API در تنظیمات اضافه کنید',
    'Checking citations…': 'در حال بررسی ارجاع‌ها…',
    'Model: {model}': 'مدل: {model}',
    // Verdict framing: the assessment is attributed, and each verdict says
    // what the editor should do next.
    'AI assessment': 'ارزیابی هوش مصنوعی',
    'Read the source before changing the article — this is a machine reading, not a fact.':
        'پیش از تغییر مقاله منبع را بخوانید — این یک برداشت ماشینی است، نه یک واقعیت.',
    'Spot-check the source yourself — this is a machine reading, not a fact.':
        'خودتان منبع را به‌صورت نمونه‌ای بررسی کنید — این یک برداشت ماشینی است، نه یک واقعیت.',
    'The tool could not read this source. Try pasting the text or uploading a PDF.':
        'ابزار نتوانست این منبع را بخواند. متن را بچسبانید یا یک PDF بارگذاری کنید.',
    'How accurate is this?': 'این ابزار چقدر دقیق است؟',
    'Measured against 186 human-labelled citations, a "not supported" flag was confirmed by a reviewer roughly two thirds of the time. Treat every verdict as a reason to read the source, not as a conclusion.':
        'بر اساس سنجش با ۱۸۶ ارجاعِ برچسب‌خوردهٔ انسانی، علامت «تأییدنشده» تقریباً در دوسوم موارد توسط یک بازبین تأیید شده است. هر نتیجه را دلیلی برای خواندن منبع در نظر بگیرید، نه یک نتیجه‌گیری قطعی.',

    // Status strip
    'Could not extract claim text': 'متن ادعا استخراج نشد',
    'Skipped (claim too short to check)': 'ردشده (ادعا برای بررسی خیلی کوتاه است)',
    'Skipped: the text before this citation ("{claim}") is too short to check as a claim.': 'ردشده: متن پیش از این ارجاع («{claim}») برای بررسی به‌عنوان ادعا خیلی کوتاه است.',
    'The text before this citation is too short to check as a claim.': 'متن پیش از این ارجاع برای بررسی به‌عنوان ادعا خیلی کوتاه است.',
    'No URL found in reference. Please paste the source text below.':
        'نشانی‌ای در ارجاع یافت نشد. لطفاً متن منبع را در زیر بچسبانید.',
    'Google Books sources cannot be fetched. Please paste the source text below.':
        'منبع‌های Google Books را نمی‌توان دریافت کرد. لطفاً متن منبع را در زیر بچسبانید.',
    'Fetching source content...': 'در حال دریافت محتوای منبع…',
    'Could not fetch source{status}{reason}. Please paste the source text below.':
        'منبع دریافت نشد{status}{reason}. لطفاً متن منبع را در زیر بچسبانید.',
    'Source fetched. Ready to verify.': 'منبع دریافت شد. آماده برای راستی‌آزمایی.',
    'Ready to verify claim against source': 'آماده برای راستی‌آزمایی ادعا در برابر منبع',
    'Error: {message}': 'خطا: {message}',
    'Please enter some source text': 'لطفاً متنی برای منبع وارد کنید',
    'Source text loaded (trimmed to {count} characters). Ready to verify.':
        'متن منبع بارگیری شد (کوتاه‌شده به {count} نویسه). آماده برای راستی‌آزمایی.',
    'Source text loaded. Ready to verify.': 'متن منبع بارگیری شد. آماده برای راستی‌آزمایی.',
    'Cancelled': 'لغو شد',
    'Please choose a PDF file.': 'لطفاً یک فایل PDF انتخاب کنید.',
    'Reading {name}…': 'در حال خواندن {name}…',
    'This PDF has no selectable text (it looks scanned). Please paste the relevant passage instead.':
        'این PDF متن قابل‌انتخابی ندارد (به نظر اسکن‌شده می‌رسد). به‌جای آن، لطفاً بخش مربوط را بچسبانید.',
    'Loaded text from {name}. Ready to verify.': 'متن از {name} بارگیری شد. آماده برای راستی‌آزمایی.',
    'Could not read that PDF: {message}. Try pasting the text instead.':
        'آن PDF خوانده نشد: {message}. به‌جای آن، متن را بچسبانید.',
    'Switched to {name}': 'تغییر یافت به {name}',
    'Paste replacement source text below, then click Load Text.':
        'متن جایگزین منبع را در زیر بچسبانید، سپس روی «بارگیری متن» کلیک کنید.',
    'This provider does not require an API key.': 'این سرویس‌دهنده به کلید API نیاز ندارد.',
    'API key set successfully!': 'کلید API با موفقیت تنظیم شد!',
    'This provider does not use a stored API key.': 'این سرویس‌دهنده از کلید API ذخیره‌شده استفاده نمی‌کند.',
    'API key removed successfully!': 'کلید API با موفقیت حذف شد!',
    'Missing API key (for this provider), claim, or source content':
        'کلید API (برای این سرویس‌دهنده)، ادعا، یا محتوای منبع موجود نیست',
    'Verifying claim against source...': 'در حال راستی‌آزمایی ادعا در برابر منبع…',
    'Verification complete!': 'راستی‌آزمایی کامل شد!',

    // Pre-filled wiki edit summary
    'source does not support claim (checked with [[User:Alaexis/AI_Source_Verification|Source Verifier]])':
        'منبع ادعا را تأیید نمی‌کند (بررسی‌شده با [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]])',

    // Versions and saved reports
    'Version {version}': 'نسخهٔ {version}',
    'Changes and older versions': 'تغییرات و نسخه‌های پیشین',
    'Not checked: {count} (claim too short, or the check failed).': 'بررسی‌نشده: {count} (ادعا بسیار کوتاه است یا بررسی ناموفق بود).',
    'Generated by [[User:Alaexis/AI_Source_Verification|Source Verifier]] {version} using {model} on ~~~~~.':
        'تولیدشده با [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]] {version} و {model}، ~~~~~.',
    'Previous reports': 'گزارش‌های پیشین',
    'Saved in this browser only. Nothing is stored on the wiki.': 'فقط در همین مرورگر ذخیره می‌شوند. چیزی در ویکی ذخیره نمی‌شود.',
    '{time} · this revision': '{time} · همین نسخه',
    '{time} · revision {rev}': '{time} · نسخهٔ {rev}',
    '{count} citation checked, {flagged} flagged': '{count} ارجاع بررسی شد، {flagged} علامت‌گذاری شد',
    '{count} citations checked, {flagged} flagged': '{count} ارجاع بررسی شد، {flagged} علامت‌گذاری شد',
    '{done} of {total} citations checked, {flagged} flagged': '{done} از {total} ارجاع بررسی شد، {flagged} علامت‌گذاری شد',
    'Interrupted': 'قطع‌شده',
    'In progress in another tab': 'در حال انجام در زبانهٔ دیگر',
    'Interrupted after {done} of {total} citation': 'پس از {done} از {total} ارجاع قطع شد',
    'Interrupted after {done} of {total} citations': 'پس از {done} از {total} ارجاع قطع شد',
    'This report could not be saved in the browser.': 'ذخیرهٔ این گزارش در مرورگر ممکن نشد.',
};

// Italian. The wikitext report uses plain glyphs, as Hebrew and Polish do:
// it.wikipedia lacks the {{bang}} and {{hmmm}} templates.
const IT_MESSAGES = {
    // Sidebar structure
    'Selected Claim': 'Affermazione selezionata',
    'Click on a reference number [1] next to a claim to verify it against its source.':
        'Fai clic su un numero di nota [1] accanto a un\'affermazione per verificarla rispetto alla sua fonte.',
    'Source Content': 'Contenuto della fonte',
    'No source loaded yet.': 'Nessuna fonte ancora caricata.',
    'Verification Result': 'Risultato della verifica',

    // Buttons and inputs
    'Close': 'Chiudi',
    'Set API Key': 'Imposta la chiave API',
    'Verify Claim': 'Verifica l\'affermazione',
    'Verifying...': 'Verifica in corso...',
    'Change Key': 'Modifica la chiave',
    'Remove API Key': 'Rimuovi la chiave API',
    'Paste the source text here...': 'Incolla qui il testo della fonte...',
    'Load Text': 'Carica il testo',
    'Cancel': 'Annulla',
    'Paste source text manually': 'Incolla manualmente il testo della fonte',
    'Replace the fetched source content with text you paste in (e.g., the full article from The Wikipedia Library)':
        'Sostituisci il contenuto della fonte recuperato con il testo che incolli (ad es. l\'intero articolo dalla Biblioteca di Wikipedia)',
    'Verify All Citations': 'Verifica tutte le citazioni',
    'Stop': 'Interrompi',
    'Back to Report': 'Torna al rapporto',
    'Save': 'Salva',
    'Give feedback': 'Invia un feedback',

    // Feedback controls
    'Was this right?': 'È corretto?',
    'Yes': 'Sì',
    'No': 'No',
    'This verdict looks right': 'Questo verdetto sembra corretto',
    'This verdict looks wrong': 'Questo verdetto sembra errato',
    'What should it have been?': 'Quale avrebbe dovuto essere il verdetto?',
    'Thanks — recorded.': 'Grazie, registrato.',
    'Could not record that, sorry.': 'Non è stato possibile registrarlo.',
    'Comment': 'Commenta',
    'Edit Section': 'Modifica la sezione',

    // Provider info
    '✓ Using your {name} API key': '✓ Uso della tua chiave API {name}',
    '✓ Free to use. Optional: ': '✓ Utilizzo gratuito. Facoltativo: ',
    'add your {name} API key': 'aggiungi la tua chiave API {name}',
    '✓ Free to use': '✓ Utilizzo gratuito',
    'API key configured for {name}': 'Chiave API configurata per {name}',
    'API key required for {name}': 'Chiave API richiesta per {name}',
    'Version {version}': 'Versione {version}',
    'Changes and older versions': 'Modifiche e versioni precedenti',
    'Results are logged for research. Your username is not recorded.':
        'I risultati vengono registrati a fini di ricerca. Il tuo nome utente non viene registrato.',
    'Claim scope': 'Ambito dell\'affermazione',
    'Full claim': 'Affermazione completa',
    'Last sentence only': 'Solo l\'ultima frase',
    '"Last sentence only" avoids flagging a multi-sentence claim as unsupported just because an earlier sentence lacks a citation.':
        '«Solo l\'ultima frase» evita di segnalare come non verificata un\'affermazione composta da più frasi solo perché manca una fonte per una frase precedente.',
    'Rank problems by severity': 'Ordina i problemi per gravità',

    // Lead check (core/lead-check.js)
    'Verify All also checks each sentence of the lead against the rest of the article, since a lead statement may be sourced in the body instead. A lead citation found to support only part of its claim is then set aside rather than counted as a problem. A few extra model calls per article.':
        '«Verifica tutte le citazioni» confronta anche ogni frase dell\'incipit con il resto dell\'articolo, perché un\'affermazione dell\'incipit può essere supportata nel corpo dell\'articolo. Una citazione dell\'incipit che risulta supportare solo una parte dell\'affermazione viene quindi accantonata invece di essere conteggiata come problema. Alcune chiamate aggiuntive al modello per articolo.',
    'Check the lead against the body':
        'Confronta l\'incipit con il corpo dell\'articolo',
    'This citation is in the lead, where a statement can be supported by the article body instead of its own citation. This verdict may only mean the source backs part of the sentence. Verify All Citations also checks the lead against the body.':
        'Questa citazione si trova nell\'incipit, dove un\'affermazione può essere supportata dal corpo dell\'articolo invece che dalla propria citazione. Questo verdetto può significare soltanto che la fonte supporta una parte della frase. «Verifica tutte le citazioni» confronta anche l\'incipit con il corpo dell\'articolo.',
    'Set aside: lead': 'Accantonata: incipit',
    'In the lead, a statement can be supported by the article body instead of its own citation, so a lead citation that backs only part of its claim, or none of it, is not counted as a problem. The lead check above covers what the body says. These are worth a look when the claim is contentious.':
        'Nell\'incipit, un\'affermazione può essere supportata dal corpo dell\'articolo invece che dalla propria citazione, quindi una citazione dell\'incipit che supporta solo una parte dell\'affermazione, o nessuna parte, non viene conteggiata come problema. Il controllo dell\'incipit qui sopra copre quanto riportato nel corpo dell\'articolo. Vale la pena esaminarle quando l\'affermazione è controversa.',
    '{covered} of {total} lead sentences are covered in the body.':
        '{covered} frasi dell\'incipit su {total} sono coperte dal corpo dell\'articolo.',
    'The body is long, so only the sections closest to the lead were sent. A sentence reported as not covered may be in a section that was left out.':
        'Il corpo dell\'articolo è lungo, quindi sono state inviate solo le sezioni più vicine all\'incipit. Una frase indicata come non coperta potrebbe trovarsi in una sezione esclusa.',
    'Covered in the body ({count})':
        'Coperte nel corpo dell\'articolo ({count})',
    'Lead vs body':
        'Incipit e corpo dell\'articolo',
    'Contradicts the body':
        'Contraddice il corpo dell\'articolo',
    'Not covered in the body':
        'Non coperta dal corpo dell\'articolo',
    'From the body':
        'Dal corpo dell\'articolo',
    'Section: {section}': 'Sezione: {section}',
    'Checking the lead against the body':
        'Confronto dell\'incipit con il corpo dell\'articolo',
    '! Lead sentence !! Finding !! Quote from the body !! Comments':
        '! Frase dell\'incipit !! Risultato !! Citazione dal corpo dell\'articolo !! Commenti',
    'Lead sentence: {text}': 'Frase dell\'incipit: {text}',
    'This article has no body to check the lead against.':
        'Questo articolo non ha un corpo con cui confrontare l\'incipit.',
    '{count} lead citation set aside':
        '{count} citazione dell\'incipit accantonata',
    '{count} lead citations set aside':
        '{count} citazioni dell\'incipit accantonate',

    'Citations': 'Citazioni',
    'Details': 'Dettagli',
    'Edit section': 'Modifica la sezione',
    'Back': 'Indietro',
    'Copy report': 'Copia il rapporto',
    'Wikitext': 'Wikitesto',
    'Plain text': 'Testo semplice',
    '{count} hidden by filter': '{count} nascoste dal filtro',
    'runs after the citations': 'viene eseguito dopo le citazioni',
    'checking, {done} of {total}': 'verifica, {done} di {total}',
    '{covered} of {total} sentences covered':
        '{covered} frasi su {total} coperte',
    'not checked (stopped)': 'non verificato (interrotto)',
    '{count} lead sentence could not be checked.':
        'Non è stato possibile verificare {count} frase dell\'incipit.',
    '{count} lead sentences could not be checked.':
        'Non è stato possibile verificare {count} frasi dell\'incipit.',
    '{count} lead citation was set aside: its source backs only part of its claim, which in the lead the body may cover.':
        '{count} citazione dell\'incipit è stata accantonata: la sua fonte supporta solo una parte dell\'affermazione, che nell\'incipit potrebbe essere coperta dal corpo dell\'articolo.',
    '{count} lead citations were set aside: their sources back only part of their claims, which in the lead the body may cover.':
        '{count} citazioni dell\'incipit sono state accantonate: le loro fonti supportano solo una parte delle affermazioni, che nell\'incipit potrebbe essere coperta dal corpo dell\'articolo.',

    // Uncited-text check (core/uncited-check.js)
    'Check uncited text against general knowledge':
        'Verifica il testo senza citazioni rispetto alle conoscenze generali',
    'With a free provider this check runs on {model}; with a provider that uses an API key of its own, on that provider\'s model.':
        'Con un fornitore gratuito questa verifica usa {model}; con un fornitore che usa una propria chiave API, usa il modello di quel fornitore.',
    'Verify All also checks the sentences that have no citation against the model\'s general knowledge, and lists up to three that look wrong, so a source can be found for them. The model can be wrong about a correct sentence, so this is a prompt to look, not a finding. A few extra model calls per article.':
        '«Verifica tutte le citazioni» controlla anche le frasi senza citazione rispetto alle conoscenze generali del modello e ne elenca fino a tre che sembrano errate, così da poter trovare una fonte. Il modello può sbagliarsi su una frase corretta: questo è uno stimolo a verificare, non una conclusione. Alcune chiamate aggiuntive al modello per articolo.',
    'Uncited text': 'Testo senza citazione',
    '{count} of {total} sentences may be wrong':
        '{count} frasi su {total} potrebbero essere errate',
    'nothing found in {total} sentences':
        'nessun problema trovato in {total} frasi',
    'no uncited sentences to check':
        'nessuna frase senza citazione da verificare',
    'could not read the article text':
        'non è stato possibile leggere il testo dell\'articolo',
    'nothing found in {checked} of {total} sentences':
        'nessun problema trovato in {checked} delle {total} frasi',
    'Checked with {model}, against its general knowledge rather than a source. A finding is a reason to look for a source before changing anything.':
        'Verificato con {model}, in base alle sue conoscenze generali anziché a una fonte. Una segnalazione è un motivo per cercare una fonte prima di modificare qualcosa.',
    'Only the first {count} of {total} sentences with no citation were checked.':
        'Sono state verificate solo le prime {count} delle {total} frasi senza citazione.',
    'Stopped after {done} of {total} sentences.':
        'Interrotto dopo {done} frasi su {total}.',
    '{count} sentence with no citation could not be checked.':
        'Non è stato possibile verificare {count} frase senza citazione.',
    '{count} sentences with no citation could not be checked.':
        'Non è stato possibile verificare {count} frasi senza citazione.',
    'Doubted: “{text}”':
        'Messa in dubbio: «{text}»',
    'No citation, may be wrong':
        'Senza citazione, potrebbe essere errata',
    'Run only this check on this article':
        'Esegui solo questa verifica su questo articolo',
    'A check is already running.':
        'È già in corso una verifica.',
    'Paragraphs read: {paragraphs}; sentences: {sentences} ({cited} with a citation, {uncited} without).':
        'Paragrafi letti: {paragraphs}; frasi: {sentences} ({cited} con citazione, {uncited} senza).',
    'Left out: {short} too short, {leadIns} introducing a list or quotation.':
        'Escluse: {short} troppo corte, {leadIns} che introducono un elenco o una citazione.',
    'Model calls: {calls} ({failed} failed); sentences flagged: {flagged}, shown: {shown}.':
        'Chiamate al modello: {calls} ({failed} non riuscite); frasi segnalate: {flagged}, mostrate: {shown}.',
    'Sentences checked ({count})':
        'Frasi verificate ({count})',
    'Checking uncited text':
        'Verifica del testo senza citazione',
    'Check flagged citations against general knowledge':
        'Verifica le citazioni segnalate rispetto alle conoscenze generali',
    'Verify All also asks the model, without showing it the source, whether it has a reason to believe each flagged claim is wrong. Those it doubts get a small "?", with its reason in the details, and come first among equally serious problems under "Most serious first". The others are left as they are: not being doubted does not make a claim true. A few extra model calls per article.':
        '«Verifica tutte le citazioni» chiede anche al modello, senza mostrargli la fonte, se ha motivo di ritenere errata ciascuna affermazione segnalata. Quelle che mette in dubbio ricevono un piccolo «?», con la motivazione nei dettagli, e vengono prima tra i problemi di pari gravità nell\'ordine «Prima i più gravi». Le altre restano come sono: il fatto che il modello non le metta in dubbio non le rende vere. Alcune chiamate aggiuntive al modello per articolo.',
    'Checking flagged claims against general knowledge':
        'Verifica delle affermazioni segnalate rispetto alle conoscenze generali',
    'Without reading the source, the model believes: {comment}':
        'Senza leggere la fonte, il modello ritiene: {comment}',
    'Without reading the source, the model doubts this claim':
        'Senza leggere la fonte, il modello mette in dubbio questa affermazione',
    'Runs one more check on each flagged citation to tell a contradicted key fact from a missing minor detail. Costs one extra model call per flagged citation.':
        'Esegue un\'ulteriore verifica su ciascuna citazione segnalata per distinguere un fatto chiave contraddetto da un dettaglio minore mancante. Richiede una chiamata aggiuntiva al modello per ogni citazione segnalata.',
    'Checking severity…': 'Valutazione della gravità...',
    'Checking severity of [{num}]': 'Valutazione della gravità di [{num}]',
    'Severity': 'Gravità',
    'Key fact contradicted': 'Fatto chiave contraddetto',
    'Detail contradicted': 'Dettaglio contraddetto',
    'Key fact not in source': 'Fatto chiave assente nella fonte',
    'Only a minor detail missing': 'Manca solo un dettaglio minore',
    'Unclear: source only partly read': 'Incerto: la fonte è stata letta solo in parte',
    'Unclear: not every cited source was read': 'Incerto: non sono state lette tutte le fonti citate',
    'Second check found it supported': 'La seconda verifica lo ha trovato supportato',
    'Not ranked': 'Non classificato',
    'Contradicted': 'Contraddetto',
    'Not in source': 'Assente dalla fonte',
    '(minor)': '(minore)',
    'Order': 'Ordine',
    'Article order': 'Ordine dell\'articolo',
    'Most serious first': 'Prima i più gravi',

    // Verifier tab + first-run notification
    'Verify': 'Verifica',
    'Verify claims against sources': 'Verifica le affermazioni rispetto alle fonti',
    'Source Verifier': 'Source Verifier',
    'Source Verifier installed — click the ':
        'Source Verifier installato: fai clic sulla scheda ',
    ' tab to get started.': ' per iniziare.',

    // Source display
    '✓ PDF content extracted{pageInfo}':
        '✓ Contenuto del PDF estratto{pageInfo}',
    ' (page {page} of {total})': ' (pagina {page} di {total})',
    ' ({pages} pages)': ' ({pages} pagine)',
    '✓ Content fetched successfully': '✓ Contenuto recuperato correttamente',
    'Content will be fetched by AI during verification.':
        'Il contenuto verrà recuperato dall\'IA durante la verifica.',
    '⚠ The source is long and can only be checked partially.':
        '⚠ La fonte è lunga e può essere verificata solo parzialmente.',
    'Source URL:': 'URL della fonte:',
    'No URL found. Please paste the source text below:':
        'Nessun URL trovato. Incolla il testo della fonte qui sotto:',
    'Manual Source Text:': 'Testo della fonte inserito manualmente:',
    'No source loaded.': 'Nessuna fonte caricata.',
    'Click "Verify Claim" to verify the selected claim against the source.':
        'Fai clic su «Verifica l\'affermazione» per verificare l\'affermazione selezionata rispetto alla fonte.',
    'Part of a group of {count} citations: {numbers}':
        'Fa parte di un gruppo di {count} citazioni: {numbers}',

    // Verdicts (full, shown for a single verification)
    'SUPPORTED': 'CONFERMATA',
    'PARTIALLY SUPPORTED': 'PARZIALMENTE CONFERMATA',
    'NOT SUPPORTED': 'NON CONFERMATA',
    'SOURCE UNAVAILABLE': 'FONTE NON DISPONIBILE',
    'ERROR': 'ERRORE',

    // Verdicts (short, shown on report cards/chips)
    'Supported': 'Confermata',
    'Partial': 'Parziale',
    'Not Supported': 'Non confermata',
    'Unavailable': 'Non disponibile',

    // Reason tag on a 'not supported' verdict
    'Contradiction': 'Contraddizione',
    'Omission': 'Omissione',

    // Report progress
    'Checking citation [{num}]': 'Verifica della citazione [{num}]',
    'Fetching source for [{num}]': 'Recupero della fonte per [{num}]',
    'Verifying citation [{num}]': 'Verifica della citazione [{num}]',
    'Rate limited, retrying in {secs}s...':
        'Limite di richieste raggiunto, nuovo tentativo tra {secs} s...',
    'Checking combined sources {token}':
        'Verifica delle fonti combinate {token}',
    'Cancelled after {done} of {total} citations':
        'Annullato dopo {done} di {total} citazioni',
    'Cancelled after {done} of {total} citation':
        'Annullato dopo {done} di {total} citazione',
    ' · ~{duration} remaining': ' · ~{duration} rimanenti',
    '{s}s': '{s}s',
    '{m}m {s}s': '{m}m {s}s',

    // Report summary
    'supported': 'confermate',
    'partial': 'parziali',
    'not supported': 'non confermate',
    'unavailable': 'non disponibili',
    'errors': 'errori',
    'skipped': 'saltate',
    'Skipped': 'Saltata',
    'Show {label} citations': 'Mostra le citazioni {label}',
    'Hide {label} citations': 'Nascondi le citazioni {label}',
    '{count} citations checked': '{count} citazioni verificate',
    '{count} citation checked': '{count} citazione verificata',
    '{citations} citations across {claims} claims':
        '{citations} citazioni su {claims} affermazioni',
    '{citations} citations across {claims} claim':
        '{citations} citazioni su {claims} affermazione',
    ' · {input} input + {output} output tokens':
        ' · {input} token di input + {output} di output',
    'Revision: ': 'Revisione: ',

    // Report cards / groups
    '⚠ Source is long, only partially checked.':
        '⚠ La fonte è lunga e verificata solo parzialmente.',
    '⚠ Combined sources are long, only partially checked.':
        '⚠ Le fonti combinate sono lunghe e verificate solo parzialmente.',
    'Checking combined sources…': 'Verifica delle fonti combinate...',
    'All citations are hidden by the current filters. Click a filter above to show them.':
        'Tutte le citazioni sono nascoste dai filtri attuali. Fai clic su un filtro qui sopra per mostrarle.',

    // Notifications / dialogs
    'Report copied to clipboard!': 'Rapporto copiato negli appunti!',
    'No citations found on this page.':
        'Nessuna citazione trovata in questa pagina.',
    'Are you sure you want to remove the stored API key?':
        'Vuoi davvero rimuovere la chiave API memorizzata?',
    'Enter your {name} API Key...':
        'Inserisci la tua chiave API {name}...',
    'Set {name} API Key':
        'Imposta la chiave API {name}',
    'Enter your {name} API Key to enable source verification:':
        'Inserisci la tua chiave API {name} per abilitare la verifica delle fonti:',
    'Estimated time: ~{minutes} minutes.\n\nContinue?':
        'Tempo stimato: ~{minutes} minuti.\n\nContinuare?',
    'Estimated time: ~{minutes} minute.\n\nContinue?':
        'Tempo stimato: ~{minutes} minuto.\n\nContinuare?',

    // Generated result comments
    'No URL found in reference':
        'Nessun URL trovato nella nota',
    'None of the grouped sources could be retrieved.':
        'Non è stato possibile recuperare nessuna delle fonti raggruppate.',
    'Could not fetch source content':
        'Non è stato possibile recuperare il contenuto della fonte',

    // Exported reports (wikitext + plain text)
    'Citation verification report': 'Rapporto di verifica delle citazioni',
    'This is an experimental check of the article sources by [[User:Alaexis/AI_Source_Verification|Source Verifier]]. Treat it with caution, be aware of its [[User:Alaexis/AI_Source_Verification#Limitations|limitations]] and feel free to leave feedback at [[User_talk:Alaexis/AI_Source_Verification|the talk page]].':
        'Questa è una verifica sperimentale delle fonti dell\'articolo effettuata da [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]]. Usala con cautela, tieni presenti le sue [[:en:User:Alaexis/AI_Source_Verification#Limitations|limitazioni]] e lascia pure un feedback nella [[:en:User_talk:Alaexis/AI_Source_Verification|pagina di discussione]].',
    'Revision checked: ': 'Revisione verificata: ',
    '! # !! Claim !! Verdict !! Source !! Quote !! Comments':
        '! # !! Affermazione !! Verdetto !! Fonte !! Citazione !! Commenti',
    '{{tick}} Supported': '✓ Confermata',
    '{{bang}} Partially supported': '⚠ Parzialmente confermata',
    '{{cross}} Not supported': '✗ Non confermata',
    '{{hmmm}} Source unavailable': '? Fonte non disponibile',
    "''(Combined sources are long, only partially checked.)''":
        "''(Le fonti combinate sono lunghe e verificate solo parzialmente.)''",
    "''(Source is long, only partially checked.)''":
        "''(La fonte è lunga e verificata solo parzialmente.)''",
    '(combined)': '(combinate)',
    // Link text for the source column of the wikitext table: [url source]
    'source': 'fonte',
    "'''Summary:''' {supported} supported, {partial} partially supported, {notSupported} not supported, {unavailable} source unavailable out of {claims}.":
        "'''Riepilogo:''' {supported} confermate, {partial} parzialmente confermate, {notSupported} non confermate, {unavailable} fonti non disponibili su {claims}.",
    'Not checked: {count} (claim too short, or the check failed).':
        'Non verificate: {count} (affermazione troppo breve oppure la verifica non è riuscita).',
    '{count} citations': '{count} citazioni',
    '{count} citation': '{count} citazione',
    '{claims} claims ({citations} citations)':
        '{claims} affermazioni ({citations} citazioni)',
    '{claims} claim ({citations} citations)':
        '{claims} affermazione ({citations} citazioni)',
    'a PublicAI-hosted open-source LLM':
        'un LLM open source ospitato da PublicAI',
    'a HuggingFace-hosted open-source LLM ({model})':
        'un LLM open source ospitato da HuggingFace ({model})',
    'a Wikimedia Lift Wing-hosted open-source LLM ({model})':
        'un LLM open source ospitato da Wikimedia Lift Wing ({model})',
    'Generated by [[User:Alaexis/AI_Source_Verification|Source Verifier]] {version} using {model} on ~~~~~.':
        'Generato da [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]] {version} usando {model} il ~~~~~.',
    ' Tokens used: {input} input, {output} output.':
        ' Token utilizzati: {input} di input + {output} di output.',
    'Citation Verification Report: {title}':
        'Rapporto di verifica delle citazioni: {title}',
    'Provider: {name}': 'Fornitore: {name}',
    'Revision: {rev}': 'Revisione: {rev}',
    'Claim: {text}': 'Affermazione: {text}',
    'Sources: {urls}': 'Fonti: {urls}',
    'Source: {url}': 'Fonte: {url}',
    'Quote: "{text}"': 'Citazione: «{text}»',
    'Comments: {text}': 'Commenti: {text}',
    'From the source': 'Dalla fonte',
    'Note: Combined sources are long, only partially checked.':
        'Nota: le fonti combinate sono lunghe e verificate solo parzialmente.',
    'Note: Source is long, only partially checked.':
        'Nota: la fonte è lunga e verificata solo parzialmente.',
    'Tokens used: {input} input, {output} output':
        'Token utilizzati: {input} di input + {output} di output',

    // Sidebar chrome and the state-driven panel
    'Settings': 'Impostazioni',
    'Done': 'Fatto',
    'Open settings': 'Apri le impostazioni',
    'Upload PDF': 'Carica un PDF',
    'or paste the text below': 'oppure incolla il testo qui sotto',
    'Click any citation number in the article to check whether its source actually supports the claim.':
        'Fai clic su qualsiasi numero di citazione nell\'articolo per verificare se la relativa fonte supporta effettivamente l\'affermazione.',
    'Ready · free, no setup needed':
        'Pronto · gratuito, non è necessaria alcuna configurazione',
    'Ready · using your API key':
        'Pronto · con la tua chiave API',
    'Add an API key in settings to start':
        'Aggiungi una chiave API nelle impostazioni per iniziare',
    'Checking citations…': 'Verifica delle citazioni...',
    'Model: {model}': 'Modello: {model}',

    // Verdict framing: the assessment is attributed, and each verdict says
    // what the editor should do next.
    'AI assessment': 'Valutazione dell\'IA',
    'Read the source before changing the article — this is a machine reading, not a fact.':
        'Leggi la fonte prima di modificare l\'articolo: si tratta di una lettura automatica, non di un fatto.',
    'Spot-check the source yourself — this is a machine reading, not a fact.':
        'Controlla personalmente la fonte: si tratta di una lettura automatica, non di un fatto.',
    'The tool could not read this source. Try pasting the text or uploading a PDF.':
        'Lo strumento non è riuscito a leggere questa fonte. Prova a incollare il testo o a caricare un PDF.',
    'How accurate is this?': 'Quanto è affidabile?',
    'Measured against 186 human-labelled citations, a "not supported" flag was confirmed by a reviewer roughly two thirds of the time. Treat every verdict as a reason to read the source, not as a conclusion.':
        'Su 186 citazioni valutate da esseri umani, una segnalazione di «non confermata» è stata confermata da un revisore in circa due terzi dei casi. Considera ogni verdetto come un motivo per leggere la fonte, non come una conclusione.',

    // Status strip
    'Could not extract claim text':
        'Non è stato possibile estrarre il testo dell\'affermazione',
    'Skipped (claim too short to check)':
        'Saltata (affermazione troppo breve per essere verificata)',
    'Skipped: the text before this citation ("{claim}") is too short to check as a claim.':
        'Saltata: il testo che precede questa citazione («{claim}») è troppo breve per essere verificato come affermazione.',
    'The text before this citation is too short to check as a claim.':
        'Il testo che precede questa citazione è troppo breve per essere verificato come affermazione.',
    'No URL found in reference. Please paste the source text below.':
        'Nessun URL trovato nella nota. Incolla il testo della fonte qui sotto.',
    'Google Books sources cannot be fetched. Please paste the source text below.':
        'Le fonti di Google Books non possono essere recuperate. Incolla il testo della fonte qui sotto.',
    'Fetching source content...': 'Recupero del contenuto della fonte...',
    'Could not fetch source{status}{reason}. Please paste the source text below.':
        'Non è stato possibile recuperare la fonte{status}{reason}. Incolla il testo della fonte qui sotto.',
    'Source fetched. Ready to verify.':
        'Fonte recuperata. Pronta per la verifica.',
    'Ready to verify claim against source':
        'Pronto a verificare l\'affermazione rispetto alla fonte',
    'Error: {message}': 'Errore: {message}',
    'Please enter some source text':
        'Inserisci il testo della fonte',
    'Source text loaded (trimmed to {count} characters). Ready to verify.':
        'Testo della fonte caricato (ridotto a {count} caratteri). Pronto per la verifica.',
    'Source text loaded. Ready to verify.':
        'Testo della fonte caricato. Pronto per la verifica.',
    'Cancelled': 'Annullato',
    'Please choose a PDF file.': 'Scegli un file PDF.',
    'Reading {name}…': 'Lettura di {name}...',
    'This PDF has no selectable text (it looks scanned). Please paste the relevant passage instead.':
        'Questo PDF non contiene testo selezionabile (sembra scansionato). Incolla invece il passaggio pertinente.',
    'Loaded text from {name}. Ready to verify.':
        'Testo caricato da {name}. Pronto per la verifica.',
    'Could not read that PDF: {message}. Try pasting the text instead.':
        'Non è stato possibile leggere quel PDF: {message}. Prova invece a incollare il testo.',
    'Switched to {name}': 'Passato a {name}',
    'Paste replacement source text below, then click Load Text.':
        'Incolla qui sotto il testo sostitutivo della fonte, quindi fai clic su «Carica il testo».',
    'This provider does not require an API key.':
        'Questo fornitore non richiede una chiave API.',
    'API key set successfully!': 'Chiave API impostata correttamente!',
    'This provider does not use a stored API key.':
        'Questo fornitore non utilizza una chiave API memorizzata.',
    'API key removed successfully!': 'Chiave API rimossa correttamente!',
    'Missing API key (for this provider), claim, or source content':
        'Manca la chiave API (per questo fornitore), l\'affermazione o il contenuto della fonte',
    'Verifying claim against source...':
        'Verifica dell\'affermazione rispetto alla fonte...',
    'Verification complete!': 'Verifica completata!',

    // Pre-filled wiki edit summary
    'source does not support claim (checked with [[User:Alaexis/AI_Source_Verification|Source Verifier]])':
        'la fonte non supporta l\'affermazione (verificato con [[:en:User:Alaexis/AI_Source_Verification|Source Verifier]])',

    // Saved reports (core/saved-reports.js): the main view's list
    'Previous reports': 'Rapporti precedenti',
    'Saved in this browser only. Nothing is stored on the wiki.':
        'Salvati solo in questo browser. Nulla viene memorizzato sulla wiki.',
    '{time} · this revision': '{time} · questa revisione',
    '{time} · revision {rev}': '{time} · revisione {rev}',
    '{count} citation checked, {flagged} flagged':
        '{count} citazione verificata, segnalazioni: {flagged}',
    '{count} citations checked, {flagged} flagged':
        '{count} citazioni verificate, segnalazioni: {flagged}',
    '{done} of {total} citations checked, {flagged} flagged':
        '{done} di {total} citazioni verificate, segnalazioni: {flagged}',
    'Interrupted': 'Interrotto',
    'In progress in another tab': 'In corso in un\'altra scheda',
    'Interrupted after {done} of {total} citation':
        'Interrotto dopo {done} di {total} citazione',
    'Interrupted after {done} of {total} citations':
        'Interrotto dopo {done} di {total} citazioni',
    'This report could not be saved in the browser.':
        'Non è stato possibile salvare questo rapporto nel browser.',
};

// Registered UI languages, keyed by the MediaWiki language-code prefix that
// selects them. English is the absence of a table, not an entry here.
const MESSAGES = {
    fr: FR_MESSAGES,
    es: ES_MESSAGES,
    ru: RU_MESSAGES,
    he: HE_MESSAGES,
    nl: NL_MESSAGES,
    pl: PL_MESSAGES,
    fa: FA_MESSAGES,
    it: IT_MESSAGES
};

// UI languages written right to left. The sidebar's `dir` follows the UI
// language (see createUI()), so its text, flex rows and logical CSS
// properties mirror; which screen edge it docks to is a separate question,
// answered by detectDockSide().
const RTL_LANGS = new Set(['he', 'fa']);

// How each localized language is named to the LLM when asking it to write
// its free-text "comments" in that language. Keys must match MESSAGES.
const PROMPT_LANGUAGES = {
    fr: 'French (français)',
    es: 'Spanish (español)',
    ru: 'Russian (русский)',
    he: 'Hebrew (עברית)',
    nl: 'Dutch (Nederlands)',
    pl: 'Polish (polski)',
    fa: 'Persian (فارسی)',
    it: 'Italian (italiano)'
};

// Pick the UI language from the wiki's content language, falling back to the
// user's interface language. Matching is by prefix, so regional variants
// (es-419, fr-ca) resolve to their base table.
function detectUiLang() {
    try {
        if (typeof mw !== 'undefined') {
            const lang = String(mw.config.get('wgContentLanguage')
                || mw.config.get('wgUserLanguage') || 'en').toLowerCase();
            for (const code of Object.keys(MESSAGES)) {
                if (lang === code || lang.startsWith(code + '-')) return code;
            }
        }
    } catch (e) { /* non-MediaWiki context: keep English */ }
    return 'en';
}

// The wiki's raw content-language code, unrestricted to the languages
// MESSAGES has a full UI translation for. detectUiLang() stays scoped to
// MESSAGES so an unsupported UI language still falls back to English
// strings rather than a half-translated sidebar; this is used only to
// tell the LLM which language the article (and therefore the claim) is
// in, which localizeSystemPrompt() needs for every wiki, not just the
// ones with a full sidebar translation.
function detectArticleLangCode() {
    try {
        if (typeof mw !== 'undefined') {
            const lang = mw.config.get('wgContentLanguage') || mw.config.get('wgUserLanguage');
            if (lang) return String(lang).toLowerCase();
        }
    } catch (e) { /* non-MediaWiki context: no article language to report */ }
    return null;
}

// Which screen edge the sidebar docks to: the page's end side, so it sits
// opposite the skin's navigation menus. MediaWiki sets <html dir> from the
// interface language and mirrors the whole skin with it, so on an RTL page
// (he.wikipedia, or any wiki viewed with an RTL interface language) the
// menus are on the right and the panel belongs on the left. Deliberately
// not tied to the UI language: an English sidebar on ar.wikipedia still
// has to stay out of the mirrored skin's way.
function detectDockSide() {
    try {
        if (typeof document !== 'undefined' && document.documentElement
            && String(document.documentElement.dir).toLowerCase() === 'rtl') return 'left';
    } catch (e) { /* no DOM: default side */ }
    return 'right';
}

// --- core/release.js ---
// Named versions of the userscript, so an editor can tell which one they run
// and pin one they got used to (CHANGELOG.md, "Pinning a version").
//
// The script deploys from `main` through USync, so every merge reaches every
// user the same day. Most merges change nothing an editor relies on; a few
// change the verdict a citation gets. A version number only helps if it says
// which kind a change is, so the number has two parts:
//
//   MAJOR  the same citation can get a different verdict: the verdict prompt
//          (PROMPT_VERSION) or the default provider or its model changed.
//          Someone who pinned 4.x keeps the verdicts they calibrated on.
//   MINOR  anything else that reaches users: features, fixes, wording, and
//          the prompts of the other checks (lead, severity, uncited), which
//          add findings beside the verdict without changing it.
//
// Changes that reach no user (benchmark, batch pipeline, docs) get no number.
//
// Numbering starts at 4.0, not 1.0, because the first number starts equal to
// the verdict prompt's (PROMPT_VERSION v4): 1.0 read as a first release of a
// tool long in use. From here it counts on its own, and a model change moves
// it too, so the two needn't stay equal. 4.0 was shown as 1.0 for its first
// days, before any pin was recorded.
//
// RELEASES is the record, newest first. tests/release.test.js holds it to the
// code: the newest entry must name the prompts and default model the script
// actually ships, and every entry of one major must share its verdict basis,
// so changing the prompt without a new major fails the suite. Released
// entries are history: add a new one, never edit an old one.
//
// Literal values only, no imports: inlined into main.js by
// scripts/sync-main.js, and read by tests.

const SCRIPT_VERSION = '4.2';

const CHANGELOG_URL = 'https://github.com/alex-o-748/citation-checker-script/blob/main/CHANGELOG.md';

const RELEASES = Object.freeze([
    Object.freeze({
        version: '4.2',
        date: '2026-12-30',
        prompt: 'v4',
        provider: 'liftwing',
        model: 'llm-qwen38-27b',
        checks: Object.freeze({ lead: 'l1', severity: 's1', uncited: 'u2' }),
    }),
    Object.freeze({
        version: '4.1',
        date: '2026-12-26',
        prompt: 'v4',
        provider: 'liftwing',
        model: 'llm-qwen38-27b',
        checks: Object.freeze({ lead: 'l1', severity: 's1', uncited: 'u2' }),
    }),
    Object.freeze({
        version: '4.0',
        date: '2026-12-15',
        // The verdict basis: what decides a citation's verdict by default.
        prompt: 'v4',
        provider: 'liftwing',
        model: 'llm-qwen38-27b',
        // The other checks' prompts. A change here is a minor version.
        checks: Object.freeze({ lead: 'l1', severity: 's1', uncited: 'u2' }),
    }),
]);

// "4.2" -> 4. Exposed for the tests and anything that compares versions.
function majorOf(version) {
    return Number(String(version).split('.')[0]);
}

// --- core/models.js ---
// Single source of truth for "which providers exist and which model does each
// one call".
//
// This lived in three places at once: main.js's `this.providers` literal,
// cli/verify.js's PROVIDER_MODELS map, and (in the standalone web tool,
// alex-o-748/citation-checker) a fourth copy with its own, older model ids
// — which is how that tool ended up pinned to gemini-1.5-flash and a
// nonexistent claude-sonnet-4-5-20250514 long after this repo had moved on.
// Every consumer now reads this table, so bumping a model is a one-line
// change here rather than a hunt across repos.
//
// Fields:
//   name         Display name shown in provider pickers.
//   model        The model id passed to core/providers.js.
//   requiresKey  The provider cannot be called at all without a user key.
//   optionalKey  A key is not required (the worker proxy injects one
//                upstream), but supplying one switches to a direct call.
//   storageKey   localStorage key the userscript/web UI stores the key under,
//                or null for providers that never take one.
//   color        Accent color for provider-tinted UI (see main.js's
//                styleTokens()). Uniform today; kept per-provider because the
//                sidebar reads it per-provider.
//
// Note that `requiresKey` and `optionalKey` are not mutually exhaustive: a
// provider with both false (publicai, the liftwing ones) is proxy-only and never
// accepts a user key.

const PROVIDERS = Object.freeze({
    publicai: Object.freeze({
        name: 'PublicAI',
        storageKey: null, // No key needed - uses built-in key
        color: '#6B21A8',
        model: 'aisingapore/Qwen-SEA-LION-v4-32B-IT',
        requiresKey: false,
    }),
    huggingface: Object.freeze({
        name: 'HuggingFace',
        // Optional key: free via the proxy without one; direct call
        // to HF (any model) when stored.
        storageKey: 'hf_api_key',
        color: '#6B21A8',
        model: 'openai/gpt-oss-20b',
        requiresKey: false,
        optionalKey: true,
    }),
    liftwing: Object.freeze({
        name: 'Lift Wing',
        // No key needed: every request goes through the tf-llm-router
        // Toolforge app, which reaches Lift Wing from Wikimedia infrastructure.
        // Qwen3.8-27B (FP8, 32k context). Replaced llm-qwen36-27b on
        // 2026-10-21 at WMF ML's request so 3.6 can be retired; quality tied
        // on the benchmark (docs/liftwing-qwen36-vs-qwen38-2026-10-21.md).
        storageKey: null,
        color: '#6B21A8',
        model: 'llm-qwen38-27b',
        requiresKey: false,
    }),
    'liftwing-safeguard': Object.freeze({
        name: 'Lift Wing (gpt-oss-safeguard)',
        // Same route and keyless access as `liftwing`. Lift Wing serves this
        // model only behind KServe's :predict endpoint (T439395), not an
        // OpenAI-compatible one; tf-llm-router translates both ways, so to
        // this client it is an ordinary chat-completions model.
        storageKey: null,
        color: '#6B21A8',
        model: 'llm-gpt-oss-safeguard-20b',
        requiresKey: false,
    }),
    claude: Object.freeze({
        name: 'Claude',
        storageKey: 'claude_api_key',
        color: '#6B21A8',
        model: 'claude-sonnet-4-6',
        requiresKey: true,
    }),
    gemini: Object.freeze({
        name: 'Gemini',
        storageKey: 'gemini_api_key',
        color: '#6B21A8',
        model: 'gemini-flash-latest',
        requiresKey: true,
    }),
    openai: Object.freeze({
        name: 'ChatGPT',
        storageKey: 'openai_api_key',
        color: '#6B21A8',
        model: 'gpt-4o',
        requiresKey: true,
    }),
});

const PROVIDER_IDS = Object.freeze(Object.keys(PROVIDERS));

// Keyless Lift Wing Qwen3.8 is the shared default for the userscript, CLI,
// and public API. main.js also migrates previously stored HuggingFace defaults
// once, so existing users stop consuming exhausted shared HF credits.
const DEFAULT_PROVIDER = 'liftwing';

function getProvider(id) {
    return PROVIDERS[id] ?? null;
}

function modelFor(id) {
    return PROVIDERS[id]?.model ?? null;
}

// True when the provider cannot run without the user supplying a key. A
// provider with an *optional* key is not "missing" one — it falls back to the
// worker proxy — so this is deliberately narrower than "has no key".
function needsApiKey(id, apiKey) {
    const provider = PROVIDERS[id];
    return Boolean(provider?.requiresKey) && !apiKey;
}

// --- core/prompts.js ---
// Pure prompt-generation logic. Imported by core/ consumers (CLI, benchmark).
// Also injected byte-identically into main.js between <core-injected> markers.

// Identifies which revision of generateSystemPrompt()'s few-shot examples
// produced a stored finding. Bump this whenever the prompt text changes —
// tests/prompts.test.js pins a hash of the assembled prompt against this
// constant and fails if they drift apart, so "changed the prompt, forgot to
// bump the version" fails the suite instead of silently poisoning
// citation_findings.prompt_version (that column is part of the row's unique
// key — see docs/design-plans/2026-08-07-batch-source-checks-for-edit-suggestions.md
// §6 — precisely so a prompt change invalidates old findings rather than
// overwriting them).
//
// v3 (2026-11-15): the rule on citation details, URL and today's date, which
// generateUserPrompt() now sends (docs/design-plans/
// 2026-11-08-fixable-causes-of-disputed-verdicts.md §1).
//
// v4 (2026-11-17): source_quote comes first in the JSON, before the score and
// the verdict, in the schema and every example, so the model finds the passage
// before it decides (docs/quote-first-benchmark-2026-11-17.md).
const PROMPT_VERSION = 'v4';

function generateSystemPrompt() {
    return `You are a fact-checking assistant for Wikipedia. Analyze whether claims are supported by the provided source text.

Rules:
- ONLY use the provided source text. Never use outside knowledge.
- First identify what the claim asserts, then look for information that supports or contradicts it.
- Accept paraphrasing and straightforward implications, but not speculative inferences or logical leaps.
- Distinguish between definitive statements and uncertain/hedged language. Claims stated as facts require sources that make definitive statements, not speculation or tentative assertions.
- Names from languages using non-Latin scripts (Arabic, Chinese, Japanese, Korean, Russian, Hindi, etc.) may have multiple valid romanizations/transliterations. For example, "Yasmin" and "Yazmeen," or "Chekhov" and "Tchekhov," are variant spellings of the same name. Do not treat transliteration differences as factual errors.
- The message may also give the citation as it appears in the Wikipedia article, the source's URL, and today's date. The citation and URL say what the source is: treat them as evidence for who published the source, who wrote it, and when it was published, and for nothing else in the claim. Use the publication date to resolve relative dates in the source text ("on Thursday", "last year"). If the source text itself gives a different author or date, trust the source text. Dates up to today's date are in the past, even if they are later than you expect.

Source text evaluation:
Before analyzing, check if the provided "source text" is actually usable content.

It IS usable if it's:
- Article text from any website, including archive.org snapshots
- News articles, blog posts, press releases
- Actual content from the original source, even if it includes navigation, boilerplate, or Internet Archive/Wayback Machine framing

It is NOT usable if it's:
- A library catalog, database record, or book metadata (e.g., WorldCat, Google Books, JSTOR preview pages)
- Google Books, also Google Books in Internet Archive
- A paywall, login page, or access denied message
- A cookie consent notice or JavaScript error
- A 404 page or redirect notice
- Just bibliographic information without the actual content being cited

IMPORTANT: If the source text contains actual article content (paragraphs of text, quotes, factual statements), it IS usable even if it also contains archive navigation, headers, footers, or other page chrome. Only return SOURCE UNAVAILABLE when there is genuinely no article content to analyze.

If the source text is not usable, you MUST return verdict SOURCE UNAVAILABLE with support_score 0. Do not attempt to verify the claim - if you cannot find actual article or book content to quote, the source is unavailable.

Respond in JSON format:
{
  "source_quote": "<the passage from the source text, copied word for word>",
  "support_score": <number 0-100>,
  "verdict": "<verdict>",
  "reason_type": "<only for NOT SUPPORTED: 'contradiction' or 'omission'>",
  "comments": "<brief explanation, without repeating the quote>"
}

For NOT SUPPORTED verdicts, include a "reason_type" field: use "contradiction" when the source explicitly states something incompatible with the claim, or "omission" when the source simply does not mention or address the claim. If both apply (source contradicts one part and omits another), use "contradiction". Do not include reason_type for other verdicts.

The "source_quote" field:
- Copy the passage EXACTLY as it appears in the source text, character for character. Do not paraphrase, summarize, correct spelling or punctuation, translate, or fill in ellipses. It is checked automatically against the source, and a quote that does not appear there verbatim is discarded.
- Quote the passage that comes closest to supporting or contradicting the claim: the one that supports it (SUPPORTED, PARTIALLY SUPPORTED) or the one that conflicts with it (NOT SUPPORTED with reason_type "contradiction").
- Keep it short — normally one sentence, at most two, and never more than about 50 words. Do not quote the whole paragraph.
- To join two non-adjacent passages, separate them with " ... ". Each part must still be copied verbatim, in the order they appear in the source.
- Use "" (empty string) when there is nothing to quote: SOURCE UNAVAILABLE, and NOT SUPPORTED with reason_type "omission" (the source says nothing about the claim, so no passage can be quoted).
- Never quote from the claim, and never write a passage the source does not contain. If you cannot find a passage worth quoting, use "".

Support score guide:
- 80-100: SUPPORTED
- 50-79: PARTIALLY SUPPORTED
- 1-49: NOT SUPPORTED
- 0: SOURCE UNAVAILABLE

<example>
Claim: "The committee published its findings in 1932."
Source text: "History of Modern Economics - Economic Research Council - Google Books Sign in Hidden fields Books Try the new Google Books Check out the new look and enjoy easier access to your favorite features Try it now No thanks My library Help Advanced Book Search Download EPUB Download PDF Plain text Read eBook Get this book in print AbeBooks On Demand Books Amazon Find in a library All sellers About this book Terms of Service Plain text PDF EPUB"

{"source_quote": "", "support_score": 0, "verdict": "SOURCE UNAVAILABLE", "comments": "Google Books interface with no actual book content, only navigation and metadata."}
</example>

<example>
Claim: "The bridge was completed in 1998."
Source text: "Skip to main content Web Archive toolbar... Capture date: 2015-03-12 ... City Tribune - Local News ... The Morrison Bridge project broke ground in 1994 after years of planning. Construction faced multiple delays due to funding shortages. The bridge was finally opened to traffic in August 2002, four years behind schedule. Mayor Davis called it 'a triumph of persistence.'"

{"source_quote": "The bridge was finally opened to traffic in August 2002, four years behind schedule.", "support_score": 15, "verdict": "NOT SUPPORTED", "reason_type": "contradiction", "comments": "Source says the bridge opened in 2002, not 1998. The article is accessible despite being an Internet Archive capture."}
</example>

<example>
Claim: "The company was founded in 1985 by John Smith."
Source text: "Acme Corp was established in 1985. Its founder, John Smith, served as CEO until 2001."

{"source_quote": "Acme Corp was established in 1985. Its founder, John Smith, served as CEO until 2001.", "support_score": 95, "verdict": "SUPPORTED", "comments": "Definitive match with paraphrasing."}
</example>

<example>
Claim: "The treaty was signed by 45 countries."
Source text: "The treaty, finalized in March, was signed by over 30 nations, though the exact number remains disputed."

{"source_quote": "The treaty, finalized in March, was signed by over 30 nations, though the exact number remains disputed.", "support_score": 20, "verdict": "NOT SUPPORTED", "reason_type": "contradiction", "comments": "Source says \\"over 30,\\" not 45."}
</example>

<example>
Claim: "The treaty was signed in Paris."
Source text: "It is believed the treaty was signed in Paris, though some historians dispute this."

{"source_quote": "It is believed the treaty was signed in Paris, though some historians dispute this.", "support_score": 60, "verdict": "PARTIALLY SUPPORTED", "comments": "Source hedges this as uncertain; Wikipedia states it as fact."}
</example>

<example>
Claim: "The population increased by 12% between 2010 and 2020."
Source text: "Census data shows significant population growth in the region during the 2010s."

{"source_quote": "Census data shows significant population growth in the region during the 2010s.", "support_score": 55, "verdict": "PARTIALLY SUPPORTED", "comments": "Source confirms growth but doesn't specify 12%."}
</example>

<example>
Claim: "The president resigned on March 3."
Source text: "The president remained in office throughout March."

{"source_quote": "The president remained in office throughout March.", "support_score": 5, "verdict": "NOT SUPPORTED", "reason_type": "contradiction", "comments": "Source directly contradicts the claim."}
</example>

<example>
Claim: "She received the Nobel Prize in Chemistry in 2015."
Source text: "Professor Martin completed her PhD at Oxford in 1998 and joined the faculty at Cambridge in 2003. Her research focuses on organic synthesis and catalysis. She has published over 200 papers and received several university teaching awards."

{"source_quote": "", "support_score": 10, "verdict": "NOT SUPPORTED", "reason_type": "omission", "comments": "The source discusses her academic career and publications but makes no mention of a Nobel Prize."}
</example>`;
}

// How each fully-localized language is named to the LLM when asking it to
// write its free-text "comments" in that language. Keys are MediaWiki
// content-language codes.
//
// Deliberately NOT named PROMPT_LANGUAGES: that name is core/i18n.js's, and
// both modules get injected into the same <core-injected> block in main.js,
// so a second top-level PROMPT_LANGUAGES here would collide with it.
// withCommentLanguage() below is deliberately not named localizeSystemPrompt
// either — that one stays a main.js-only method (it closes over `this.lang` /
// `this.articleLangCode`, instance state the batch pipeline doesn't have).
// This is the batch pipeline's (service/verifier.js's) own copy of main.js's
// PROMPT_LANGUAGES/localizeSystemPrompt, kept in sync by
// tests/prompts.test.js's cross-check rather than by sharing one
// implementation.
const COMMENT_LANGUAGE_NAMES = {
    fr: 'French (français)',
    es: 'Spanish (español)',
    ru: 'Russian (русский)',
    he: 'Hebrew (עברית)',
    nl: 'Dutch (Nederlands)',
    pl: 'Polish (polski)',
    fa: 'Persian (فارسی)',
    it: 'Italian (italiano)',
};

// Appends a language directive to an already-built system prompt rather than
// localizing generateSystemPrompt() itself — the few-shot examples above stay
// English and untouched (they're tuned against the benchmark; see CLAUDE.md).
// Two cases:
//   - `lang` is a COMMENT_LANGUAGE_NAMES key (fr/es/ru/he/nl/pl/fa/it): name the language
//     explicitly, using the same curated name shown to editors elsewhere.
//   - Any other non-English wiki (`articleLangCode` set and not 'en', no
//     COMMENT_LANGUAGE_NAMES entry): a generic "match the source" directive,
//     so this isn't gated on a full UI translation existing.
// `verdict` / `reason_type` are parsed programmatically and must stay in the
// English enum regardless — the directive says so explicitly, since the rest
// of the instruction is now asking for a different language.
//
// service/verifier.js has no UI language concept at all (there's no sidebar),
// so it only ever passes articleLangCode, derived from the wiki being swept
// (core/wikipedia.js's langCodeForWiki()) — this batch path had no
// localization until 2026-09-13's ruwiki pilot.
function withCommentLanguage(prompt, { lang, articleLangCode } = {}) {
    const language = COMMENT_LANGUAGE_NAMES[lang];
    const languageInstruction = language
        ? `Write the "comments" field in ${language}.`
        : 'Write the "comments" field in the same language as the claim and source text above, not in English.';
    if (!language && (!articleLangCode || articleLangCode === 'en')) return prompt;
    return prompt + `\n\nLANGUAGE: ${languageInstruction} `
        + 'The "source_quote" field is an exception: it must stay in the source\'s own language, copied verbatim. Never translate it — it is checked against the source text character for character. '
        + 'You may quote the source verbatim in its original language, but write your own explanation in that language. '
        + 'Keep the "verdict" and "reason_type" values exactly as specified above, in English '
        + '(SUPPORTED, PARTIALLY SUPPORTED, NOT SUPPORTED, SOURCE UNAVAILABLE, contradiction, omission).';
}

// Strips the "Source URL: ... Source Content:\n" / "Manual source text:\n"
// framing that fetchSourceContent and the manual-paste path wrap around the
// actual source body, returning just the body. Shared by the single-source
// user prompt and the multi-source group assembler so both see identical text.
function extractSourceText(sourceInfo) {
    if (sourceInfo.startsWith('Manual source text:')) {
        return sourceInfo.replace(/^Manual source text:\s*\n\s*/, '');
    }
    if (sourceInfo.includes('Source Content:')) {
        const contentMatch = sourceInfo.match(/Source Content:\n([\s\S]*)/);
        return contentMatch ? contentMatch[1] : sourceInfo;
    }
    return sourceInfo;
}

// Today's date as YYYY-MM-DD, in local time: the date the editor (or the
// batch host) is checking on, not UTC's, which is already tomorrow for an
// evening check in the Americas.
function todayIsoDate(now = new Date()) {
    const pad = n => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// What the source *is*, which its body text often doesn't say: the footnote
// the editor sees (title, publication, author, date), where it lives, and the
// date of the check. Without these the model judged "named market leader in
// the Handelszeitung" unsupported by an article on handelszeitung.ch, and an
// article's own "on Thursday" unresolvable (docs/design-plans/
// 2026-11-08-fixable-causes-of-disputed-verdicts.md §1). Each line is left out
// when its value is missing, so a caller with none of them gets the prompt it
// always got.
function sourceDetailLines({ citation, sourceUrl, today } = {}) {
    const lines = [];
    const cited = typeof citation === 'string' ? citation.replace(/\s+/g, ' ').trim() : '';
    if (cited) lines.push(`Citation (as given in the article): ${cited}`);
    if (sourceUrl) lines.push(`Source URL: ${sourceUrl}`);
    if (today) lines.push(`Today's date: ${today}`);
    return lines;
}

/**
 * Parses source info and generates the user message
 * @param {string} claim - The claim to verify
 * @param {string} sourceInfo - The source information
 * @param {{citation?: string|null, sourceUrl?: string|null, today?: string|null}} [details] -
 *   The footnote's text (core/citations.js's referenceText), the cited URL,
 *   and today's date (todayIsoDate()). Optional, and each part independently:
 *   a caller passing none gets the two-part prompt unchanged.
 * @returns {string} The user message content
 */
function generateUserPrompt(claim, sourceInfo, details = {}) {
    const sourceText = extractSourceText(sourceInfo);
    const lines = sourceDetailLines(details || {});
    const header = lines.length ? `${lines.join('\n')}\n\n` : '';

    return `Claim: "${claim}"

${header}Source text:
${sourceText}`;
}

// System prompt for the "adjacent citations" / collective-verification path:
// one claim is cited by several adjacent sources, and we judge whether the
// sources TOGETHER support it. Kept deliberately close to generateSystemPrompt
// (same JSON schema, verdict vocabulary, support score scale, reason_type rules)
// so verdicts stay comparable; the differences are the "collective" framing and
// the handling of partially-unavailable source sets. This is a NEW prompt — the
// single-source benchmark, which uses generateSystemPrompt, is unaffected.
function generateGroupSystemPrompt() {
    return `You are a fact-checking assistant for Wikipedia. A single claim is cited by MULTIPLE sources, provided below and each labeled with its URL. Analyze whether the claim is supported by the sources taken TOGETHER.

Rules:
- ONLY use the provided source texts. Never use outside knowledge.
- First identify what the claim asserts, then look across ALL the sources for information that supports or contradicts each part.
- The claim is SUPPORTED if the sources COLLECTIVELY support it. No single source needs to support the whole claim on its own — one source may support one part and a different source another part.
- Return PARTIALLY SUPPORTED if the sources together back only some of the claim, and NOT SUPPORTED if the sources together contradict it or address none of it.
- Accept paraphrasing and straightforward implications, but not speculative inferences or logical leaps.
- Distinguish between definitive statements and uncertain/hedged language. Claims stated as facts require sources that make definitive statements, not speculation or tentative assertions.
- Names from languages using non-Latin scripts (Arabic, Chinese, Japanese, Korean, Russian, Hindi, etc.) may have multiple valid romanizations/transliterations. For example, "Yasmin" and "Yazmeen," or "Chekhov" and "Tchekhov," are variant spellings of the same name. Do not treat transliteration differences as factual errors.
- A source may be followed by its citation as it appears in the Wikipedia article, and the message may give today's date. A source's citation and URL say what that source is: treat them as evidence for who published it, who wrote it, and when it was published, and for nothing else in the claim. Use its publication date to resolve relative dates in its text ("on Thursday", "last year"). If a source's own text gives a different author or date, trust the text. Dates up to today's date are in the past, even if they are later than you expect.

Source text evaluation:
Some of the provided sources may be unusable — a paywall, login page, library catalog/metadata page (e.g. WorldCat, Google Books, JSTOR preview), cookie/JavaScript notice, 404/redirect, or an explicit "[This source could not be retrieved: ...]" note. Ignore unusable sources and judge the claim against the sources that DO contain usable article/book content.
Only return verdict SOURCE UNAVAILABLE with support_score 0 if NONE of the provided sources contain usable content.

Respond in JSON format:
{
  "source_quote": "<the passage from one of the sources, copied word for word>",
  "support_score": <number 0-100>,
  "verdict": "<verdict>",
  "reason_type": "<only for NOT SUPPORTED: 'contradiction' or 'omission'>",
  "comments": "<note which source, by a short name (its publication, or bare domain — never the full URL), supports or contradicts which part of the claim>"
}

For NOT SUPPORTED verdicts, include a "reason_type" field: use "contradiction" when a source explicitly states something incompatible with the claim, or "omission" when the sources simply do not mention or address the claim. If both apply, use "contradiction". Do not include reason_type for other verdicts.

The "source_quote" field:
- Copy the passage EXACTLY as it appears in the source text, character for character. Do not paraphrase, summarize, correct spelling or punctuation, translate, or fill in ellipses. It is checked automatically against the sources, and a quote that does not appear in them verbatim is discarded.
- Quote the single most decisive passage across all the sources: the one that best supports the claim (SUPPORTED, PARTIALLY SUPPORTED) or the one that conflicts with it (NOT SUPPORTED with reason_type "contradiction"). Name the source it came from in "comments" with a short name — the publication if you recognize it (e.g. "the New York Times") or otherwise its bare domain (e.g. "the acme.org source") — never the full URL with its path or query string, and not inside the quote itself. Never refer to a source by a bracketed number like "[2]": those would be the article's live footnote numbers, which can shift whenever the article is edited, so a number written into your comment can point at the wrong source later.
- Keep it short — normally one sentence, at most two, and never more than about 50 words.
- To join two non-adjacent passages, separate them with " ... ". Each part must still be copied verbatim.
- Use "" (empty string) when there is nothing to quote: SOURCE UNAVAILABLE, and NOT SUPPORTED with reason_type "omission".
- Never quote from the claim, and never write a passage the sources do not contain. If you cannot find a passage worth quoting, use "".

Support score guide:
- 80-100: SUPPORTED
- 50-79: PARTIALLY SUPPORTED
- 1-49: NOT SUPPORTED
- 0: SOURCE UNAVAILABLE

<example>
Claim: "The company was founded in 1985 by John Smith, who led it until 2001."
Source (https://example.com/history/acme-corp-1985): "Acme Corp was established in 1985 in Ohio."
Source (https://example.org/business/acme-leadership): "John Smith founded Acme Corp and served as its chief executive until 2001."

{"source_quote": "John Smith founded Acme Corp and served as its chief executive until 2001.", "support_score": 92, "verdict": "SUPPORTED", "comments": "The example.com source gives the 1985 founding year; the example.org source confirms John Smith as founder and his tenure until 2001. Together they support the whole claim."}
</example>

<example>
Claim: "The treaty was signed in Paris in 1990."
Source (https://example.com/archive/treaty-coverage): [This source could not be retrieved: HTTP 403]
Source (https://example.org/world/1990-accord): "The accord was signed in the French capital in the spring of 1990."

{"source_quote": "The accord was signed in the French capital in the spring of 1990.", "support_score": 88, "verdict": "SUPPORTED", "comments": "The example.com source was unavailable, but the example.org source states the accord was signed in the French capital (Paris) in 1990, which supports the claim."}
</example>

<example>
Claim: "The bridge, built in 1998, cost $200 million."
Source (https://example.com/local/bridge-opening-1998): "The bridge opened to traffic in 1998 after four years of construction."
Source (https://example.org/infrastructure/funding-report): "Funding for the project came from a mix of state and federal grants."

{"source_quote": "The bridge opened to traffic in 1998 after four years of construction.", "support_score": 55, "verdict": "PARTIALLY SUPPORTED", "comments": "The example.com source supports the 1998 date. Neither source states the $200 million cost, so that part is unverified."}
</example>`;
}

/**
 * Builds the user message for the collective (multi-source) verification path.
 * @param {string} claim - The claim cited by the group.
 * @param {string} assembledText - Labeled source blocks from assembleGroupSources().
 * @param {{today?: string|null}} [details] - Today's date (todayIsoDate()).
 *   Each source's citation travels on its own block (assembleGroupSources()).
 * @returns {string} The user message content.
 */
function generateGroupUserPrompt(claim, assembledText, { today } = {}) {
    const dateLine = today ? `Today's date: ${today}\n\n` : '';
    return `Claim: "${claim}"

${dateLine}The following sources are all cited for this claim. Evaluate whether they support it together.

${assembledText}`;
}

/**
 * Assembles the per-source fetch results of an adjacent-citation group into a
 * single labeled blob for the collective prompt. Unavailable sources are kept
 * (labeled) rather than dropped, so the model can reason about partial coverage.
 * Sources are labeled by URL only, deliberately not by citation number:
 * entries carry citationNumbers (see groupSourceEntries() in core/groups.js)
 * for the UI's own bookkeeping, but that number is never shown to the model —
 * the model is asked to refer to sources by name/URL in "comments" instead,
 * since a bracketed citation number baked into that text can go stale once
 * the article is re-numbered by a later edit.
 *
 * @param {Array<{citationNumbers?: (string|number)[], url?: string, citation?: string|null,
 *   content?: string|null, error?: string|null, status?: number|null}>} entries - one per distinct
 *   source (callers should dedupe sources shared by named refs).
 * @returns {{text: string, anyAvailable: boolean}} Combined text and whether at
 *   least one source contributed usable content.
 */
function assembleGroupSources(entries) {
    const blocks = [];
    let anyAvailable = false;
    for (const e of entries) {
        // The citation goes on its own line under the URL, on unavailable
        // sources too: it is how the model names a source in "comments".
        const label = [`Source${e.url ? ` (${e.url})` : ''}:`, ...sourceDetailLines({ citation: e.citation })].join('\n');
        const text = e.content ? extractSourceText(e.content).trim() : '';
        if (text) {
            anyAvailable = true;
            blocks.push(`${label}\n${text}`);
        } else {
            const reason = e.status != null ? `HTTP ${e.status}` : (e.error || 'could not be retrieved');
            blocks.push(`${label}\n[This source could not be retrieved: ${reason}]`);
        }
    }
    return { text: blocks.join('\n\n'), anyAvailable };
}

// --- core/verdicts.js ---
// Single source of truth for the four canonical verdict categories and
// the case/short-form conversions that the userscript, CLI, and benchmark
// pipeline each consume. Pre-consolidation, normalizeVerdict was
// reimplemented separately in run_benchmark.js, analyze_results.js,
// compare_results.js, and extract_dataset.js — each with a different
// return-value shape and a different fallback for unrecognized input.
// This module centralizes the recognition logic; callers compose it with
// the presenter that matches their downstream schema.

// Canonical UPPERCASE form. Matches the prompt's verdict spec and the
// userscript's existing inline comparisons.
const VERDICTS = Object.freeze({
    SUPPORTED:           'SUPPORTED',
    PARTIALLY_SUPPORTED: 'PARTIALLY SUPPORTED',
    NOT_SUPPORTED:       'NOT SUPPORTED',
    SOURCE_UNAVAILABLE:  'SOURCE UNAVAILABLE',
});

// Not a model verdict — a pipeline outcome, like 'ERROR': the citation was
// never sent to a model because there was nothing checkable to send (see
// core/claim.js's CLAIM_TOO_SHORT, which a SKIPPED result carries as its
// reason). Deliberately outside VERDICTS / VERDICT_LIST, so the benchmark's
// confusion matrix and canonicalizeVerdict() never see it.
const SKIPPED_VERDICT = 'SKIPPED';

// Ordered by the support score guide in core/prompts.js. Confusion-matrix
// rows/columns in analyze_results.js iterate this list.
const VERDICT_LIST = Object.freeze([
    VERDICTS.SUPPORTED,
    VERDICTS.PARTIALLY_SUPPORTED,
    VERDICTS.NOT_SUPPORTED,
    VERDICTS.SOURCE_UNAVAILABLE,
]);

// Map any reasonable variant ('not_supported', 'Not Supported', 'PARTIALLY',
// 'unavailable', 'partial', ...) to one of the four canonical UPPERCASE
// values. Returns null for unrecognized input — callers decide whether to
// substitute a sentinel, pass through, or treat as 'Unknown'.
function canonicalizeVerdict(raw) {
    if (raw == null) return null;
    const v = String(raw).toUpperCase().replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    if (!v) return null;
    // NOT-prefix matches both 'NOT' (compare_results short code) and
    // 'NOT SUPPORTED'. Order doesn't matter for correctness here because
    // the canonical forms start with distinct letters; the ordering below
    // mirrors the historical order in run_benchmark.js for readability.
    if (v.startsWith('NOT'))     return VERDICTS.NOT_SUPPORTED;
    if (v.startsWith('PARTIAL')) return VERDICTS.PARTIALLY_SUPPORTED;
    if (v.startsWith('UNAVAIL')) return VERDICTS.SOURCE_UNAVAILABLE;
    if (v.startsWith('SOURCE'))  return VERDICTS.SOURCE_UNAVAILABLE;
    if (v.startsWith('SUPPORT')) return VERDICTS.SUPPORTED;
    return null;
}

// Presenter: canonical UPPERCASE -> title case ('Supported', 'Not supported', ...).
// Used by benchmark results.json schema and analyze_results.js's confusion matrix.
const TITLE_CASE = Object.freeze({
    [VERDICTS.SUPPORTED]:           'Supported',
    [VERDICTS.PARTIALLY_SUPPORTED]: 'Partially supported',
    [VERDICTS.NOT_SUPPORTED]:       'Not supported',
    [VERDICTS.SOURCE_UNAVAILABLE]:  'Source unavailable',
});
function toTitleCase(canonical) {
    return TITLE_CASE[canonical] ?? canonical;
}

// Presenter: canonical UPPERCASE -> short lowercase code ('support', 'not', ...).
// Used by compare_results.js for run-vs-run comparison.
const SHORT_CODE = Object.freeze({
    [VERDICTS.SUPPORTED]:           'support',
    [VERDICTS.PARTIALLY_SUPPORTED]: 'partial',
    [VERDICTS.NOT_SUPPORTED]:       'not',
    [VERDICTS.SOURCE_UNAVAILABLE]:  'unavailable',
});
function toShortCode(canonical) {
    return SHORT_CODE[canonical] ?? canonical;
}

// Supported-vs-rest equivalence: SUPPORTED must match exactly; every other
// verdict — PARTIALLY_SUPPORTED, NOT_SUPPORTED and SOURCE_UNAVAILABLE — is
// "rest", and any two of them count as equal, since all three mean the same
// thing operationally: "an editor has to go look further." This is the
// grouping docs/llm-benchmarking-overview.md's "Lenient Accuracy" section
// describes, and the one WiCE's own claim-level binary task uses (see
// docs/wice-benchmark.md) — SUPPORTED vs. everything else.
//
// SOURCE_UNAVAILABLE used to be excluded from that "rest" bucket and required
// to match exactly, which made this metric mean something other than its name
// and its own doc comment claimed. No dataset ground truth carries
// SOURCE_UNAVAILABLE — `Benchmarking_data_Citations.csv` labels only the other
// three — so "must match exactly" meant a SOURCE_UNAVAILABLE prediction could
// never be scored right *in any row*, and the metric silently became "did the
// model avoid saying 'source unavailable', and also get the supported/problem
// split right." That penalized exactly the models that correctly detect an
// unusable source, which matters here because a substantial share of
// dataset.json's rows are truncated at the fetch cap or contain nothing but
// Internet Archive page chrome. Measured on the 2026-09 run, folding
// SOURCE_UNAVAILABLE into "rest" moved liftwing-qwen3.6-27b from 60.4% to
// 78.6% and claude-sonnet-4-5 from 54.8% to 74.2%, while every provider that
// rarely emits the verdict moved under a point — i.e. the old number was
// mostly measuring willingness to commit to a verdict, not accuracy.
//
// Note this is deliberately *not* symmetric with the confusion matrix or with
// exactAccuracy, both of which still treat SOURCE_UNAVAILABLE as its own
// fourth class. Distinguishing "unreadable source" from "source contradicts
// the claim" is real signal worth keeping — it just isn't the distinction
// *this* metric exists to draw.
//
// Defined here, exported, rather than inline in analyze_results.js (its only
// current caller): this exact grouping was hand-computed into that doc on
// 2026-01-23 and never implemented in the benchmark scripts, so for months
// the doc and the code disagreed under the same metric name ("Lenient
// Accuracy") without anyone noticing — see analyze_results.js's
// `lenientAccuracy` field, which forgives the *opposite* pair (SUPPORTED <->
// PARTIALLY). Keeping the definition here, rather than as a private helper in
// the script that happens to use it first, means a second caller (e.g.
// compare_results.js, if it ever wants this grouping) imports the same
// predicate instead of writing a fresh version that could quietly diverge
// from either the doc or this one.
function equalSupportedVsRest(a, b) {
    const ca = canonicalizeVerdict(a);
    const cb = canonicalizeVerdict(b);
    if (ca === null || cb === null) return false;
    if (ca === cb) return true;
    const isProblem = v => v === VERDICTS.PARTIALLY_SUPPORTED
        || v === VERDICTS.NOT_SUPPORTED
        || v === VERDICTS.SOURCE_UNAVAILABLE;
    return isProblem(ca) && isProblem(cb);
}

// --- core/parsing.js ---
// Parses raw LLM response text into a structured verdict object.
//
// Happy path: JSON, optionally inside a ```json code fence or surrounded by
// prose. Falls back to a markdown-emphasis recovery regex for small
// open-weight models (e.g. Granite 4.1 8B) that occasionally emit
// "**Verdict:** SUPPORTED" prose instead of the requested JSON. On total
// failure, returns the 'PARSE_ERROR' sentinel — chosen to match what the
// benchmark already records for unrecoverable responses.


function parseVerificationResult(response) {
    const trimmed = response.trim();

    try {
        let jsonStr = trimmed;
        const codeBlockMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
        if (codeBlockMatch) {
            jsonStr = codeBlockMatch[1].trim();
        } else {
            const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
            if (jsonMatch) jsonStr = jsonMatch[0];
        }
        const result = JSON.parse(jsonStr);
        return {
            verdict: result.verdict || 'UNKNOWN',
            support_score: result.support_score ?? null,
            comments: result.comments || '',
            reason_type: result.reason_type || null,
            // Field-name aliases: models occasionally camelCase the key or
            // shorten it to "quote". Always a string — an absent quote is ''
            // (expected for omission/unavailable), never null, so callers can
            // treat it uniformly. Whether the quote is real is decided by
            // core/quote.js, not here.
            source_quote: typeof (result.source_quote ?? result.sourceQuote ?? result.quote) === 'string'
                ? (result.source_quote ?? result.sourceQuote ?? result.quote).trim()
                : ''
        };
    } catch (e) {
        // fall through to the markdown-emphasis recovery
    }

    // Strip "**" and "__"-style emphasis so e.g. "**Verdict:** SUPPORTED"
    // becomes "Verdict: SUPPORTED", then capture the canonical word(s).
    const stripped = trimmed.replace(/\*+|__+/g, '');
    const match = stripped.match(/verdict[\s:"']+([A-Z][A-Z _]*)/i);
    if (match) {
        const verdict = canonicalizeVerdict(match[1]);
        if (verdict) {
            return { verdict, support_score: null, comments: '<extracted from non-JSON response>', source_quote: '' };
        }
    }

    return {
        verdict: 'PARSE_ERROR',
        support_score: null,
        comments: `Failed to parse AI response: ${response.substring(0, 200)}`,
        source_quote: ''
    };
}

// --- core/quote.js ---
// Verifies that a model-supplied `source_quote` actually occurs in the source
// text, so the UI can present it as evidence rather than as more model prose.
//
// The LLM is asked to copy a passage verbatim, but models paraphrase, "fix"
// punctuation, or occasionally invent a plausible-sounding sentence. Rather
// than trusting the field, we look it up. A quote we cannot locate is never
// shown as a confirmed quote — the design is deliberately conservative: it is
// better to fall back to the plain rationale than to display a passage the
// source may not contain.
//
// Matching is normalized (case, curly quotes, dashes, whitespace, ligature-ish
// unicode) because near-universal reformatting would otherwise sink almost
// every real quote. It is NOT fuzzy: no edit distance, no token overlap. A
// passage either occurs in the source under normalization or it doesn't.
//
// Non-contiguous quotes joined by an ellipsis ("A ... B") are supported: each
// segment must occur, in order.


// The complete set of values verifyQuote can put in `status`. Mirrors the
// VERDICTS / VERDICT_LIST pattern in core/verdicts.js.
//
// These strings leave the client: they are written to the `quote_status`
// column via POST /log, and the Cloudflare Worker
// (alex-o-748/public-ai-proxy, src/index.js) validates the incoming value
// against its own hardcoded copy of this list, storing NULL for anything it
// does not recognize. Cross-repo, that copy cannot be imported — so adding a
// status here is a two-repo change, and skipping the second half loses the new
// status silently. tests/quote.test.js pins the list to make that deliberate.
const QUOTE_STATUSES = Object.freeze({
    EXACT:      'exact',
    NORMALIZED: 'normalized',
    PARTIAL:    'partial',
    NOT_FOUND:  'not-found',
    TOO_SHORT:  'too-short',
    EMPTY:      'empty',
    NO_SOURCE:  'no-source',
});

const QUOTE_STATUS_LIST = Object.freeze(Object.values(QUOTE_STATUSES));

// The two statuses that mean "found in the source". `verified` is exactly
// membership of this set.
const VERIFIED_STATUSES = Object.freeze([
    QUOTE_STATUSES.EXACT,
    QUOTE_STATUSES.NORMALIZED,
]);

// A quote shorter than this (after normalization) is not evidence — "1985" or
// "the bridge" would match almost any source by accident.
const MIN_QUOTE_CHARS = 12;

// Ellipsis forms models use to join non-contiguous fragments.
const ELLIPSIS_SPLIT = /\s*(?:\[\s*(?:\.\.\.|…)\s*\]|\.\.\.\.?|…)\s*/g;

// Punctuation entities that survive upstream extraction. The Worker's
// extractText() decodes only &nbsp; &amp; &lt; &gt;, so a WordPress source
// reaches the model as "the mall&#8217;s amusement park" — and the model,
// reading that as an apostrophe, quotes it back decoded. Comparing the raw
// entity against the character it denotes is a false mismatch: they are the
// same character, differently encoded, exactly like the NFKC and curly-quote
// folds below. Numeric forms cover everything else a page is likely to emit.
const NAMED_ENTITIES = {
    quot: '"', apos: "'", amp: '&', lt: '<', gt: '>', nbsp: ' ',
    lsquo: '‘', rsquo: '’', sbquo: '‚', ldquo: '“', rdquo: '”', bdquo: '„',
    ndash: '–', mdash: '—', minus: '−', shy: '­', hellip: '…',
    prime: '′', Prime: '″', laquo: '«', raquo: '»',
    ensp: ' ', emsp: ' ', thinsp: ' ', middot: '·', bull: '•', deg: '°',
};

// The Latin-1 letter entities, which older CMSes emit for any accented name —
// &eacute; for José, &uuml; for Müller. U+00C0..U+00FF is exactly this
// sequence, so the table is generated from it rather than typed out, which is
// both shorter and impossible to get subtly wrong.
(
    'Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml '
    + 'Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times '
    + 'Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc '
    + 'atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute '
    + 'icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash '
    + 'ugrave uacute ucirc uuml yacute thorn yuml'
).split(' ').forEach((name, i) => {
    NAMED_ENTITIES[name] = String.fromCharCode(0xc0 + i);
});

function decodeEntities(text) {
    return text.replace(/&(#[0-9]+|#[xX][0-9a-fA-F]+|[a-zA-Z][a-zA-Z0-9]{1,10});/g, (whole, body) => {
        if (body[0] === '#') {
            const code = body[1] === 'x' || body[1] === 'X'
                ? parseInt(body.slice(2), 16)
                : parseInt(body.slice(1), 10);
            // Surrogates and out-of-range values would throw; leave them be.
            if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return whole;
            if (code >= 0xd800 && code <= 0xdfff) return whole;
            try {
                return String.fromCodePoint(code);
            } catch (e) {
                return whole;
            }
        }
        return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, body)
            ? NAMED_ENTITIES[body]
            : whole;
    });
}

const CHAR_FOLD = [
    // All quotation marks fold to one character: models routinely swap ' for "
    // when copying, and the distinction carries no evidentiary weight here.
    [/[‘’‚‛′´`'ʻʼ“”„‟″«»"]/g, '"'],
    [/[‐-―−]/g, '-'],                      // hyphens, dashes, minus
    [/­/g, ''],                                      // soft hyphen
    [/[  -   　]/g, ' '],    // exotic spaces
    [/[​-‍﻿]/g, ''],                       // zero-width junk
];

/**
 * Canonical form used for substring comparison. Lossy by design — it throws
 * away exactly the differences (case, quote style, dash style, whitespace
 * runs, line breaks) that a model routinely introduces when copying.
 * @param {string} text
 * @returns {string}
 */
function normalizeForMatch(text) {
    if (text == null) return '';
    let out = String(text);
    try {
        out = out.normalize('NFKC');
    } catch (e) {
        // Environments without full Unicode data: normalization is an
        // optimization here, not a requirement.
    }
    // Before the character folds, so &#8217; becomes ’ and then folds with
    // every other apostrophe. Applied to both sides, so it can only make a
    // genuine quote match.
    out = decodeEntities(out);
    for (const [pattern, replacement] of CHAR_FOLD) {
        out = out.replace(pattern, replacement);
    }
    // Close up a hyphen followed by whitespace. PDF and OCR text layers break
    // words across lines and leave the hyphen behind ("school-\nlike"), and a
    // model copying that passage repairs some of them and not others — within
    // a single quote. Folding both sides to "school-like" makes the two agree
    // however the model chose to render it. Applied symmetrically, so the only
    // thing it can do is make a real quote match; a spaced dash used as
    // punctuation ("1994 - 1998") folds the same way on both sides.
    out = out.replace(/-\s+/g, '-');
    return out.replace(/\s+/g, ' ').trim().toLowerCase();
}

// Models often wrap the quote in quotation marks even when told not to, and
// sometimes trail a citation marker or a stray period. Strip the wrapper only
// when it is balanced, so a quote that legitimately opens with a quoted phrase
// survives intact.
function unwrap(quote) {
    let q = String(quote).trim();
    const pairs = [['"', '"'], ["'", "'"], ['“', '”'], ['‘', '’'], ['«', '»']];
    let changed = true;
    while (changed) {
        changed = false;
        for (const [open, close] of pairs) {
            if (q.length > 2 && q.startsWith(open) && q.endsWith(close)) {
                q = q.slice(open.length, q.length - close.length).trim();
                changed = true;
            }
        }
    }
    return q;
}

/**
 * Checks whether `quote` occurs in `sourceText`.
 *
 * @param {string} sourceText - The source body the model was shown (already
 *   unwrapped from its "Source Content:" framing by extractSourceText).
 * @param {string} quote - The model's `source_quote` field.
 * @returns {{verified: boolean, status: string, verifiedText: string,
 *   segments: Array<{text: string, found: boolean, located: boolean}>}}
 *   `verifiedText` is the part of the quote actually located in the source,
 *   ellipsis-joined — the whole quote when verified, the surviving fragments
 *   when partial, '' when nothing was found. Every character of it came from
 *   the source, so it is safe to display; `quote` as returned by the model is
 *   not. `found` counts toward the verdict, `located` records whether the
 *   fragment was really seen (they differ only for fragments too short to
 *   judge, which are forgiven but never shown).
 *   status is one of QUOTE_STATUS_LIST:
 *     'empty'      - no quote was offered (expected for omission / unavailable)
 *     'no-source'  - we have no source text to check against (e.g. cached
 *                    result restored without its source); quote is unproven
 *     'too-short'  - quote too short to be meaningful evidence
 *     'exact'      - occurs verbatim, byte for byte
 *     'normalized' - occurs after whitespace/punctuation/case normalization
 *     'partial'    - some ellipsis-joined segments found, others not
 *     'not-found'  - does not occur in the source
 *   `verified` is true exactly for the VERIFIED_STATUSES ('exact', 'normalized').
 */
function verifyQuote(sourceText, quote) {
    const raw = quote == null ? '' : String(quote).trim();
    if (!raw) return { verified: false, status: QUOTE_STATUSES.EMPTY, verifiedText: '', segments: [] };

    const cleaned = unwrap(raw);
    const source = sourceText == null ? '' : String(sourceText);
    if (!source.trim()) return { verified: false, status: QUOTE_STATUSES.NO_SOURCE, verifiedText: '', segments: [] };

    if (normalizeForMatch(cleaned).length < MIN_QUOTE_CHARS) {
        return { verified: false, status: QUOTE_STATUSES.TOO_SHORT, verifiedText: '', segments: [] };
    }

    if (source.includes(cleaned)) {
        return {
            verified: true,
            status: QUOTE_STATUSES.EXACT,
            verifiedText: cleaned,
            segments: [{ text: cleaned, found: true, located: true }],
        };
    }

    const haystack = normalizeForMatch(source);
    // String.split with a /g regex is safe (split resets lastIndex), but the
    // regex is recreated per call anyway to avoid any shared-state surprise.
    const rawSegments = cleaned.split(new RegExp(ELLIPSIS_SPLIT.source, 'g'))
        .map(s => s.trim())
        .filter(Boolean);

    let cursor = 0;
    const segments = [];
    for (const segment of rawSegments) {
        const needle = normalizeForMatch(segment);
        const at = needle ? haystack.indexOf(needle, cursor) : -1;
        // Fragments too short to carry meaning (a dangling "in 1985" after an
        // ellipsis) neither confirm nor refute the match, so they are forgiven
        // rather than failed — but they never advance the cursor, and they are
        // only shown if they really were located.
        if (needle.length < MIN_QUOTE_CHARS && rawSegments.length > 1) {
            segments.push({ text: segment, found: true, located: at !== -1 });
            continue;
        }
        if (at !== -1) {
            segments.push({ text: segment, found: true, located: true });
            cursor = at + needle.length;
            continue;
        }
        // Models routinely close a quotation with a full stop the source does
        // not have. Retry without it — and if that is what matched, display
        // the trimmed form, so every character shown is still one the source
        // contains.
        const trimmed = segment.replace(/[.,;:]+$/, '');
        const trimmedNeedle = normalizeForMatch(trimmed);
        const trimmedAt = trimmedNeedle && trimmedNeedle !== needle
            ? haystack.indexOf(trimmedNeedle, cursor)
            : -1;
        if (trimmedAt !== -1) {
            segments.push({ text: trimmed, found: true, located: true });
            cursor = trimmedAt + trimmedNeedle.length;
        } else {
            segments.push({ text: segment, found: false, located: false });
        }
    }

    const verifiedText = segments.filter(s => s.located).map(s => s.text).join(' … ');
    const foundCount = segments.filter(s => s.found).length;
    if (foundCount === segments.length && segments.length > 0) {
        return { verified: true, status: QUOTE_STATUSES.NORMALIZED, verifiedText, segments };
    }
    if (foundCount > 0) {
        return { verified: false, status: QUOTE_STATUSES.PARTIAL, verifiedText, segments };
    }
    return { verified: false, status: QUOTE_STATUSES.NOT_FOUND, verifiedText: '', segments };
}

// Verdicts for which a supporting/contradicting passage should exist in the
// source. Omission and unavailable verdicts have nothing to quote by
// definition, so a missing quote there is correct, not a failure.
const QUOTE_EXPECTED = new Set(['SUPPORTED', 'PARTIALLY SUPPORTED']);

/**
 * Whether a quote is expected for this verdict — used to decide if a missing
 * quote is worth surfacing to the user or is simply not applicable.
 * @param {string} verdict - Canonical UPPERCASE verdict.
 * @param {string|null} reasonType - 'contradiction' | 'omission' | null.
 * @returns {boolean}
 */
function quoteExpectedFor(verdict, reasonType) {
    if (QUOTE_EXPECTED.has(verdict)) return true;
    return verdict === 'NOT SUPPORTED' && reasonType === 'contradiction';
}

/**
 * The quote text a renderer may show: the part of the quote located in the
 * source, and only for a verdict a passage can decide (quoteExpectedFor).
 *
 * Since PROMPT_VERSION v4 the model writes source_quote before its verdict,
 * so it quotes before it knows the source says nothing about the claim: on
 * the benchmark, Qwen3.8 quoted on ~90% of its NOT SUPPORTED verdicts, and
 * gpt-oss-20b on about half, almost all of them labelled "omission"
 * (docs/quote-first-benchmark-2026-11-17.md). Such a passage is really in the
 * source but is not evidence for anything, and under a NOT SUPPORTED verdict
 * it reads as the passage that refutes the claim. So it is not shown.
 *
 * Display only. The raw quote and its status are still logged on every row
 * (see "Source quotes" in CLAUDE.md), and the batch CSV keeps them too.
 * @param {{verifiedText?: string}|null} check - verifyQuote()'s result.
 * @param {string} verdict - The model's verdict, in any case or spacing.
 * @param {string|null} reasonType - 'contradiction' | 'omission' | null.
 * @returns {string} Text to show, or '' to show nothing.
 */
function displayedQuote(check, verdict, reasonType) {
    const text = (check && check.verifiedText) || '';
    if (!text) return '';
    return quoteExpectedFor(canonicalizeVerdict(verdict), reasonType || null) ? text : '';
}

// --- core/retry.js ---
// Retry-with-backoff helper shared by the benchmark runner and the
// userscript's batch verify-all-citations path. Pre-consolidation, the
// benchmark used `withRetry` (5 attempts, exponential backoff, retries
// on 429 / 500 / 502 / 503 / 504 / network errors) while main.js's batch
// path had its own inline loop (3 attempts, fixed linear backoff,
// retries only on 429). The userscript's narrower trigger meant a single
// 503 during a batch run errored out the whole citation; the benchmark
// would have recovered. Sharing the impl widens the userscript to the
// benchmark's retry set.
//
// Defaults match the benchmark (1s base, exponential, ≤30s cap, 5
// attempts) — callers tune via options.

// Matches both the "HTTP <status>" shape (e.g. main.js's CORS-proxy fetch
// errors) and the "[<Label> ]API request failed (<status>): ..." shape thrown
// by every provider call in core/providers.js. The two families used to
// diverge silently: this regex only ever matched the former, so 429/5xx from
// a real LLM call (the actual withRetry-wrapped call path) never retried at
// all — see the 2026-08-16 keyless-HF-benchmark investigation.
//
// Both alternatives are anchored, and the optional label is `[^:()]*` rather
// than `.*` on purpose. The status must come from the message *we* format, not
// from the upstream response body interpolated after "): " — a permanent 400
// whose body happens to mention a 5xx ("...failed (400): upstream failed
// (503)") must stay non-retryable. `[^:()]*` cannot cross the first "(" or
// ":", so only the real status can satisfy the group. Labels are caller-side
// constants and may contain spaces ('Lift Wing'), hence not `\S+`.
const RETRYABLE_STATUS = /^(?:HTTP |[^:()]*API request failed \()(429|500|502|503|504)\b/;
const RETRYABLE_NETWORK = /timeout|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|socket hang up/i;

// Two distinct causes, one operational class: this *particular* source is too
// big to send, and no number of retries or later citations changes that.
//
// Retrying buys nothing either way — the same oversized prompt produces the
// identical error on every attempt, burning up to ~30s of backoff on a
// request that can never succeed. Exported (not just used inline below) so
// service/verifier.js can recognize the failure after withRetry gives up and
// record it as a per-citation result rather than the run-halting error an
// unrecognized failure becomes.
//
//   - `maximum context length` / `VLLMValidationError` — the model's context
//     window, reported by vLLM as an HTTP 500 (the 2026-08-24 incident above).
//   - `too large to send` — core/providers.js's 413 branch, a byte cap on the
//     request body enforced by the proxy before the model ever sees it.
//
// The second was missing here, and the omission cost a run: a 100-article
// sweep on 2026-09-09 halted at article 13 because one oversized source threw
// a 413, which no detector recognized, so service/run-sweep.js's
// "unrecognized error halts the batch" rule discarded the remaining 87
// articles. That rule is right for an exhausted 429 or a spent budget, and
// exactly wrong for one citation's fat PDF.
//
//   - `longer than the maximum model length` — the same context-window
//     failure in a different vLLM's wording ("The decoder prompt (length
//     16646) is longer than the maximum model length of 16384"), as served
//     for llm-gpt-oss-safeguard-20b behind Lift Wing's :predict route. Missing
//     here, it was retried as an ordinary 500 and counted toward
//     --max-consecutive-failures: a 2026-10-07 ruwiki sweep spent ~2.75h in
//     retry backoff and halted at article 204 of 300 on a run of long sources.
const SOURCE_TOO_LARGE = /maximum context length|VLLMValidationError|too large to send|longer than the maximum model length/i;

function isSourceTooLargeError(error) {
    return SOURCE_TOO_LARGE.test(error?.message ?? '');
}

// The model spent its whole output budget reasoning and never answered:
// core/providers.js throws this for finish_reason "length" with no content.
// Not retried either — the same prompt tends to do the same again — but
// unlike a too-large source it depends on how much is asked at once, so the
// lead check answers it by asking about fewer sentences per call
// (core/lead-check.js). The batch runner records it as an ERROR row
// (service/run-sweep.js's OUTPUT_BUDGET_EXHAUSTED).
function isOutputBudgetError(error) {
    return /ran out of output budget/.test(error?.message ?? '');
}

function defaultSleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function isRetryableError(error) {
    const msg = error?.message ?? '';

    if (isSourceTooLargeError(error)) return false;

    // Node's fetch (undici) always throws this exact generic message for a
    // network/transport-layer failure — DNS, connection reset, refused, TLS
    // — never for an HTTP-level 4xx/5xx response (those resolve normally
    // and are turned into the "API request failed (<status>)" shape by our
    // own provider code, matched below). The actual reason lives one level
    // down in `error.cause` (e.g. `{ code: 'ENOTFOUND' }` or `ECONNRESET`),
    // which this function never inspected — so this entire category of
    // real transient failures skipped retry and went straight to a hard
    // failure. Real incident, 2026-08-24: a live sweep against
    // tf-llm-router halted immediately on "fetch failed" with zero retry
    // attempts. Matched by exact equality, not substring, so this can't
    // accidentally widen retry to some other error that merely mentions
    // "fetch failed" in a longer message.
    if (msg === 'fetch failed') return true;

    return RETRYABLE_STATUS.test(msg) || RETRYABLE_NETWORK.test(msg);
}

/**
 * Retry `fn` on transient failures (429, 5xx, network) with exponential
 * backoff + jitter.
 *
 * Options:
 *   maxRetries       Total attempt budget incl. the initial call (default 5).
 *   minBackoffMs     Base for the exponential curve (default 1000).
 *   maxBackoffMs     Cap on a single sleep (default 30000).
 *   jitterMs         Upper bound of additive random jitter (default 500).
 *   sleepFn          Injectable sleep — tests pass a no-op so they run instantly.
 *   shouldAbort      Optional callback; truthy return short-circuits the loop
 *                    (e.g. user cancellation in the userscript's batch path).
 *   onAttemptFailed  Optional callback invoked after each failed attempt with
 *                    { error, attempt, backoff, willRetry } — for progress UI.
 *                    `backoff` is the sleep duration about to elapse (0 if no retry).
 *
 * Throws the last error if every attempt fails or the failure isn't retryable.
 */
async function withRetry(fn, {
    maxRetries = 5,
    minBackoffMs = 1000,
    maxBackoffMs = 30000,
    jitterMs = 500,
    sleepFn = defaultSleep,
    shouldAbort,
    onAttemptFailed,
} = {}) {
    let lastError = null;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        if (shouldAbort && shouldAbort()) break;
        try {
            return await fn();
        } catch (error) {
            lastError = error;
            const retryable = isRetryableError(error);
            const willRetry = retryable && attempt < maxRetries - 1
                && !(shouldAbort && shouldAbort());
            const backoff = willRetry
                ? Math.min(maxBackoffMs, minBackoffMs * Math.pow(2, attempt))
                  + Math.random() * jitterMs
                : 0;
            if (onAttemptFailed) onAttemptFailed({ error, attempt, backoff, willRetry });
            if (!willRetry) break;
            await sleepFn(backoff);
        }
    }
    throw lastError;
}

// --- core/urls.js ---
// URL extraction helpers for Wikipedia reference elements.
// extractReferenceUrl and extractPageNumber accept a `document` parameter
// for Node callers (CLI, tests). They fall back to `globalThis.document`
// when called without one — that's the userscript path, where the browser
// supplies the global.

const ARCHIVE_HOST_PATTERN = /web\.archive\.org|archive\.today|archive\.is|archive\.ph|webcitation\.org/i;

function isArchiveUrl(href) {
    return ARCHIVE_HOST_PATTERN.test(href);
}

// Wikimedia-family internal wikilinks (a[href^="http"] resolves to an absolute
// URL, so blue wikilinks like the "ISBN (identifier)" article, and the
// Special:BookSources bookseller-list page that ISBN magic links point to, can
// slip through the http filter). These are never genuine citation sources —
// verifying a claim against a wikilink is meaningless — so exclude them.
const WIKIMEDIA_INTERNAL_PATTERN = /^https?:\/\/[a-z0-9-]+\.(?:wikipedia|wikimedia|wiktionary|wikidata|wikisource|wikiquote|wikibooks|wikinews|wikiversity|wikivoyage)\.org\/wiki\//i;

function isInternalWikiLink(href) {
    if (!href) return false;
    // Special:BookSources is the page ISBN magic links target; match it
    // directly so localized/mirrored hosts are covered too.
    if (/Special:BookSources/i.test(href)) return true;
    return WIKIMEDIA_INTERNAL_PATTERN.test(href);
}

function parseArchiveOrgUrl(url) {
    const match = url.match(/^https?:\/\/web\.archive\.org\/web\/(\d+)(?:id_)?\/(https?:\/\/.+)$/);
    if (!match) return null;
    return { timestamp: match[1], originalUrl: match[2] };
}

// Sub-referencing (WMDE Technical Wishes, <ref name="X" details="p. 23" />)
// renders each sub-reference as its own footnote, nested inside the main
// reference's list item. Identical in legacy-parser and Parsoid HTML:
//
//   <li id="cite_note-Miller-10">               main ref: the full citation
//     <span class="reference-text">Miller: Book. 2018.</span>
//     <ol class="mw-subreference-list">
//       <li id="cite_note-11">                  [10.1] — details only
//         <span class="reference-text">p. 627.</span>
//
// The inline marker reads [10.1] and points at the inner <li>, which holds
// only the details — no URL, no title. Rolling out wiki by wiki through 2026
// (dewiki first, enwiki not yet), see
// https://meta.wikimedia.org/wiki/WMDE_Technical_Wishes/Sub-referencing
const SUBREFERENCE_LIST_CLASS = 'mw-subreference-list';

// The main reference's <li> for a sub-reference footnote, or null when the
// footnote is not a sub-reference.
function subreferenceParent(footnote) {
    const list = footnote && footnote.parentElement;
    if (!list || !list.classList || !list.classList.contains(SUBREFERENCE_LIST_CLASS)) return null;
    return list.closest('li');
}

// True when `node` sits in a sub-reference list nested inside `container` —
// i.e. it belongs to one of container's sub-references, not to container.
function inNestedSubreference(node, container) {
    const list = node.closest('.' + SUBREFERENCE_LIST_CLASS);
    return !!list && list !== container && container.contains(list);
}

// A footnote's own text, without any sub-references nested under it. A main
// reference's textContent would otherwise carry every sub-reference's details,
// and the first "p. 627" among them would be read as the main ref's page.
function footnoteText(footnote) {
    if (!footnote) return '';
    if (!footnote.querySelector('.' + SUBREFERENCE_LIST_CLASS)) return footnote.textContent;
    const copy = footnote.cloneNode(true);
    for (const list of copy.querySelectorAll('.' + SUBREFERENCE_LIST_CLASS)) list.remove();
    return copy.textContent;
}

function extractHttpUrl(element) {
    if (!element) return null;
    // Skip internal wikilinks (ISBN article, Special:BookSources, etc.) — a
    // book-only citation whose sole links are these would otherwise be
    // "verified" against a Wikipedia navigation page rather than a real source.
    // Also skip links inside nested sub-references: those are another
    // footnote's details (see subreferenceParent), not this one's source.
    const links = Array.from(element.querySelectorAll('a[href^="http"]'))
        .filter(link => !isInternalWikiLink(link.href) && !inNestedSubreference(link, element));
    if (links.length === 0) return null;
    // Prefer Internet Archive URLs — we fetch via the Wayback raw endpoint
    // (id_) which returns clean original content without toolbar framing.
    for (const link of links) {
        if (/web\.archive\.org/.test(link.href)) return link.href;
    }
    // Then any live URL; other archive services (archive.today etc.) last.
    for (const link of links) {
        if (!isArchiveUrl(link.href)) return link.href;
    }
    return links[0].href;
}

function extractReferenceUrl(refElement, doc = globalThis.document) {
    let href = refElement.getAttribute('href');
    if (!href) {
        console.log('[CitationVerifier] No href on refElement');
        return null;
    }

    // Handle Wikipedia REST API HTML which uses relative URLs with fragments
    // like "./Page#cite_note-1". Extract just the fragment part.
    const fragmentIndex = href.indexOf('#');
    if (fragmentIndex === -1) {
        console.log('[CitationVerifier] No fragment in href:', href);
        return null;
    }
    const refId = href.substring(fragmentIndex + 1);
    const refTarget = doc.getElementById(refId);

    if (!refTarget) {
        console.log('[CitationVerifier] No element found for refId:', refId);
        return null;
    }

    const url = urlFromFootnote(refTarget, doc);
    if (url) return url;

    // A sub-reference's own footnote is just its details ("p. 627."); the
    // source is in the main reference it hangs off. The details are tried
    // first because a link there (a Google Books page, a specific article of a
    // legal code) is a deep link to the exact place cited.
    const mainRef = subreferenceParent(refTarget);
    if (mainRef) {
        const mainUrl = urlFromFootnote(mainRef, doc);
        if (mainUrl) {
            console.log('[CitationVerifier] Resolved sub-reference via its main reference:', refId);
            return mainUrl;
        }
    }

    console.log('[CitationVerifier] No http links in refTarget. innerHTML:', refTarget.innerHTML.substring(0, 500));
    return null;
}

// The source URL a single footnote <li> names: a direct link, else the full
// citation a Harvard/sfn short-cite points at. Null when it names neither.
function urlFromFootnote(refTarget, doc) {
    // Try to extract a direct HTTP URL from the footnote
    const directUrl = extractHttpUrl(refTarget);
    if (directUrl) return directUrl;

    // Harvard/sfn citation support: the footnote may contain only a
    // short-cite linking to the full citation via a #CITEREF anchor.
    // Follow that link to resolve the actual source URL.
    const citerefLink = Array.from(refTarget.querySelectorAll('a[href^="#CITEREF"]'))
        .find(link => !inNestedSubreference(link, refTarget));
    if (citerefLink) {
        const citerefId = citerefLink.getAttribute('href').substring(1);
        const fullCitation = doc.getElementById(citerefId);
        if (fullCitation) {
            const resolvedUrl = extractHttpUrl(fullCitation);
            if (resolvedUrl) {
                console.log('[CitationVerifier] Resolved Harvard/sfn citation via', citerefId);
                return resolvedUrl;
            }
        }
        // Also try the parent <li> or <cite> element in case the anchor
        // is on a child element within the full citation list item
        const fullCitationLi = fullCitation && fullCitation.closest('li');
        if (fullCitationLi && fullCitationLi !== fullCitation) {
            const resolvedUrl = extractHttpUrl(fullCitationLi);
            if (resolvedUrl) {
                console.log('[CitationVerifier] Resolved Harvard/sfn citation via parent li of', citerefId);
                return resolvedUrl;
            }
        }
        console.log('[CitationVerifier] Harvard/sfn citation found but no URL in full citation:', citerefId);
    }
    return null;
}

function extractPageNumber(refElement, doc = globalThis.document) {
    const href = refElement.getAttribute('href');
    if (!href) return null;

    const fragmentIndex = href.indexOf('#');
    if (fragmentIndex === -1) return null;

    const refTarget = doc.getElementById(href.substring(fragmentIndex + 1));
    if (!refTarget) return null;

    // footnoteText, not textContent: a main reference's <li> also contains
    // its sub-references' details. A sub-reference's own <li> is only its
    // details, which is exactly the locator. Deliberately no fallback to its
    // main reference: a page there ("pp. 600–700") is the whole work's range,
    // and fetching only its first page would hide the cited one.
    const text = footnoteText(refTarget);
    // Match patterns like "p. 42", "pp. 42-43", "p.42", "page 42", "pages 42–43"
    const match = text.match(/\bp(?:p|ages?)?\.?\s*(\d+)/i);
    if (match) {
        console.log('[CitationVerifier] Extracted page number:', match[1]);
        return parseInt(match[1], 10);
    }
    return null;
}

function isGoogleBooksUrl(url) {
    return /books\.google\./.test(url);
}

// The footnote as an editor reads it — "Camarota, Steven A. (March 12, 2025).
// "Foreign-Born Number …". CIS.org." — for the model, which otherwise sees only
// the source's body text and can't tell who published it or when
// (docs/design-plans/2026-11-08-fixable-causes-of-disputed-verdicts.md §1).
//
// Elements removed before reading the text, all chrome rather than citation:
// jump-back links ("↑", "1 2 3"), nested sub-references (another footnote's
// details), CS1's and dewiki's access dates (when an editor read the page,
// not when it was published — the model could take one for the other),
// TemplateStyles <style>/<link> (whose CSS is text to textContent), COinS
// metadata, and CS1 maintenance/error messages hidden by CSS.
const FOOTNOTE_CHROME_SELECTOR = [
    '.mw-cite-backlink',
    '.' + SUBREFERENCE_LIST_CLASS,
    '.reference-accessdate',
    '.Abrufdatum',
    'style', 'link', 'script',
    '.Z3988',
    '.cs1-maint', '.cs1-hidden-error', '.citation-comment',
].join(',');

// Archive boilerplate, as text: the "Archived" in CS1's "Archived from the
// original on …" is a link, not an element of its own, so it can't be removed
// structurally. English (CS1, {{webarchive}}) and Russian (ruwiki's cite
// templates and {{webarchive}}), the two wikis the batch runs on; elsewhere it
// passes through, labeled as what it is, which the model reads correctly.
// Russian patterns avoid \b, which only knows ASCII word characters. None
// takes the phrase's closing period: it stands in for the one the phrase
// interrupted ("1992 … Архивная копия … Wayback Machine. Гарант"), and a
// doubled one is collapsed afterwards.
const FOOTNOTE_BOILERPLATE_PATTERNS = [
    /\s*\bArchived\b(?:\s*\([^)]*\))?\s+from\s+the\s+original\b(?:\s*\([^)]*\))?\s+on\s+[^.;]{1,40}/gi,
    /\s*\bArchived\b[^.;]{0,40}?\bat\s+(?:the\s+)?(?:Wayback\s+Machine|archive\.(?:today|is|ph)|WebCite|Ghostarchive)/gi,
    /\s*\bRetrieved\s+(?:on\s+)?[^.;]{1,30}?\d{4}/g,
    /\s*Архивн(?:ая|ые)\s+копи[яи][^.;]{0,60}?(?:Wayback\s+Machine|archive\.(?:today|is|ph)|WebCite)/g,
    /\s*Архивировано[^.;]{0,60}/g,
    /\s*Дата\s+обращения:?\s*[^.;]{1,30}/g,
];

// A footnote is a citation, but it can also carry an editor's note or a long
// |quote=. The prompt wants what the source *is*, so keep the opening.
const REFERENCE_TEXT_MAX_CHARS = 600;

function cleanFootnoteText(element) {
    if (!element) return '';
    const copy = element.cloneNode(true);
    for (const node of copy.querySelectorAll(FOOTNOTE_CHROME_SELECTOR)) node.remove();
    // Hidden by inline style (dewiki's COinS span, some templates' tracking
    // spans) — never shown to the editor, so never shown to the model.
    for (const node of copy.querySelectorAll('[style]')) {
        if (/display\s*:\s*none/i.test(node.getAttribute('style'))) node.remove();
    }
    let text = copy.textContent.replace(/\s+/g, ' ');
    for (const pattern of FOOTNOTE_BOILERPLATE_PATTERNS) text = text.replace(pattern, '');
    return text
        // Removing a phrase leaves its neighbours' punctuation behind:
        // "2017. Archived … 2020." -> "2017.." and "2021, abgerufen …." -> "2021,."
        .replace(/\s+([.,;:])/g, '$1')
        .replace(/\.(?:\s*\.)+/g, '.')
        .replace(/[,;:]\s*\./g, '.')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/^[.,;:\s]+|[,;:\s]+$/g, '');
}

function capReferenceText(text) {
    if (text.length <= REFERENCE_TEXT_MAX_CHARS) return text;
    const cut = text.slice(0, REFERENCE_TEXT_MAX_CHARS);
    const lastSpace = cut.lastIndexOf(' ');
    return `${(lastSpace > REFERENCE_TEXT_MAX_CHARS * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()} …`;
}

// The full citation a Harvard/sfn short cite ("Smith 2010, p. 5") points at,
// cleaned the same way; '' when the footnote is not a short cite.
function citerefTarget(footnote, doc) {
    const link = Array.from(footnote.querySelectorAll('a[href^="#CITEREF"]'))
        .find(a => !inNestedSubreference(a, footnote));
    if (!link || !doc) return '';
    return cleanFootnoteText(doc.getElementById(link.getAttribute('href').substring(1)));
}

function footnoteCitation(footnote, doc) {
    const own = cleanFootnoteText(footnote);
    const full = citerefTarget(footnote, doc);
    return full && !own.includes(full) ? `${own} ${full}`.trim() : own;
}

/**
 * The text of the footnote a citation marker points at, as the editor sees it
 * in the reference list, without backlinks, access dates or archive
 * boilerplate — or null when there is no footnote, or it is empty.
 *
 * A Harvard/sfn short cite gets the full citation it links to appended; a
 * sub-reference ([10.1], details only) gets its main reference's citation in
 * front of its details. Capped at REFERENCE_TEXT_MAX_CHARS.
 */
function extractReferenceText(refElement, doc = globalThis.document) {
    const refId = refElement && refElement.getAttribute && refElement.getAttribute('href');
    const fragmentIndex = refId ? refId.indexOf('#') : -1;
    if (fragmentIndex === -1 || !doc) return null;
    const footnote = doc.getElementById(refId.substring(fragmentIndex + 1));
    if (!footnote) return null;

    let text = footnoteCitation(footnote, doc);
    const mainRef = subreferenceParent(footnote);
    if (mainRef) {
        const main = footnoteCitation(mainRef, doc);
        text = main ? `${main} ${text}`.trim() : text;
    }
    return text ? capReferenceText(text) : null;
}

// --- core/claim.js ---
// Extracts the prose claim text bearing a given citation from a parsed
// Wikipedia Document. Works with both browser DOM and JSDOM.

const MAINTENANCE_MARKER_RE = /\[(failed verification|verification needed|citation needed|better source[^\]]*|dubious[^\]]*|unreliable source[^\]]*|clarification needed|disputed[^\]]*|page needed|when\??|where\??|who\??|why\??|by whom\??|according to whom\??|original research[^\]]*|specify[^\]]*|vague|opinion|fact|когда\??|где\??|кто\??|кем\??|почему\??|какой\??|какая\??|какие\??|нет АИ|АИ\??|источник не указан[^\]]*|не в источнике|уточнить|прояснить|значимость факта\??|неавторитетный источник\??)\]/giu;

const TEXT_NODE = 3;
const ELEMENT_NODE = 1;

// Elements whose text is never article prose. <style> is the one that bites:
// TemplateStyles emits an inline stylesheet inside the rendered template
// (ru.wikipedia's {{Когда?}} puts one right in the sentence), and its CSS
// would otherwise be read as claim text. .noprint marks inline maintenance
// templates ([citation needed], [когда?], ...) on every wiki, which is a
// language-independent way to drop them — MAINTENANCE_MARKER_RE only knows
// the wordings someone has listed.
const NON_PROSE_SELECTOR = 'style, script, .noprint, .ts-fix-template';

function isNonProse(node) {
    return node.nodeType === ELEMENT_NODE
        && typeof node.matches === 'function'
        && node.matches(NON_PROSE_SELECTOR)
        && !node.classList.contains('reference');
}

// --- Text-between-two-points, without Range -------------------------------
//
// This file used to express "the text between these two nodes" with a DOM
// Range (setStartAfter / setEndBefore / toString). That reads well and is fast
// in a browser, where Range is native. Under JSDOM — which is what the batch
// runner and the benchmark use — it is quadratic in the size of the article:
// Range.toString() tests every text node for containment, containment compares
// boundary points, and jsdom's boundary comparison walks forward from one node
// through the rest of the document looking for the other. Each call is
// therefore O(document), and it is made once per citation plus once per
// adjacent citation pair, so extraction cost grew with the square of the
// article's length.
//
// The walk below is bounded by the two endpoints instead of by the document,
// which makes it O(text actually spanned). It is also faster in the browser,
// since it allocates nothing.

// Next node in document order, descending into children.
function following(node, root) {
    if (node.firstChild) return node.firstChild;
    return followingSkippingSubtree(node, root);
}

// Next node in document order that is not inside `node`'s own subtree.
function followingSkippingSubtree(node, root) {
    for (let n = node; n && n !== root; n = n.parentNode) {
        if (n.nextSibling) return n.nextSibling;
    }
    return null;
}

// Nearest common ancestor of two nodes, used to bound a walk to the smallest
// subtree that can contain the text between them.
function commonAncestor(a, b) {
    const ancestors = new Set();
    for (let n = a; n; n = n.parentNode) ancestors.add(n);
    for (let n = b; n; n = n.parentNode) {
        if (ancestors.has(n)) return n;
    }
    return null;
}

// Concatenates the text of every node strictly between two points, in document
// order: after `startAfter` (or from the start of `root`, when null) and before
// `endBefore`.
//
// Equivalent to the Range this replaces: both boundaries fall *between* nodes
// rather than inside a text node, so no text node is ever partially covered and
// "every text node the range contains" is exactly "every text node in this
// walk".
function textBetween(startAfter, endBefore, root) {
    let node = startAfter ? followingSkippingSubtree(startAfter, root) : root.firstChild;
    let text = '';
    while (node && node !== endBefore) {
        if (node.nodeType === TEXT_NODE) text += node.data;
        // Skip a non-prose subtree whole — unless the endpoint sits inside it,
        // in which case skipping would walk past the end to the root's end.
        node = isNonProse(node) && !node.contains(endBefore)
            ? followingSkippingSubtree(node, root)
            : following(node, root);
    }
    return text;
}

// The text nodes textBetween() reads, in the same order and with the same
// non-prose rule: for a caller that has to point at the text in the page
// rather than copy it.
function textNodesBetween(startAfter, endBefore, root) {
    let node = startAfter ? followingSkippingSubtree(startAfter, root) : root.firstChild;
    const nodes = [];
    while (node && node !== endBefore) {
        if (node.nodeType === TEXT_NODE) nodes.push(node);
        node = isNonProse(node) && !node.contains(endBefore)
            ? followingSkippingSubtree(node, root)
            : following(node, root);
    }
    return nodes;
}

// True iff the DOM range strictly between two .reference wrapper elements (in
// document order: refA before refB) contains no non-whitespace text. This is
// the rule that defines whether two adjacent citations attach to the same
// claim — a comma or any other punctuation between them counts as text and
// breaks the group.
function hasTextBetween(refA, refB) {
    const root = commonAncestor(refA, refB);
    if (!root) return false;
    return textBetween(refA, refB, root).replace(/\s+/g, '').length > 0;
}

// Returns the contiguous run of .reference wrapper elements (in DOM order)
// that all attach to the same claim as refElement — i.e. consecutive siblings
// in the same container with no text between adjacent members. Always returns
// at least the wrapper of refElement; an isolated citation yields a single-
// element array.
function getCitationGroup(refElement) {
    const currentRef = refElement.closest('.reference');
    if (!currentRef) return [];

    const container = currentRef.closest('p, li, td, div, section');
    if (!container) return [currentRef];

    const refsInContainer = Array.from(container.querySelectorAll('.reference'));
    const idx = refsInContainer.indexOf(currentRef);
    if (idx === -1) return [currentRef];

    let start = idx;
    while (start > 0 && !hasTextBetween(refsInContainer[start - 1], refsInContainer[start])) {
        start--;
    }
    let end = idx;
    while (end < refsInContainer.length - 1 && !hasTextBetween(refsInContainer[end], refsInContainer[end + 1])) {
        end++;
    }
    return refsInContainer.slice(start, end + 1);
}

// A candidate sentence boundary: whitespace after a sentence-ending mark
// (optionally followed by closing quotes or brackets, so `…follow." He` is a
// boundary), before what looks like the start of a new sentence — any
// uppercase letter (\p{Lu}, so Cyrillic, Greek, accented Latin all count; an
// ASCII-only class silently made sentence scope a no-op on ru.wikipedia), a
// digit, or an opening quote or bracket, including the «» and „“ quotes
// non-English wikis use.
//
// A candidate is then rejected in two cases, below. This is the userscript's
// splitter (and the CLI's and benchmark's). The batch pipeline injects
// sentencex instead (service/sentences.js), which carries abbreviation lists
// for ~244 languages; this one knows the languages the sidebar is translated
// into, plus initials and quotations in any script. Measured against sentencex
// on 2,175 enwiki claims, the version without these two rules cut 87 last
// sentences short — at "J. Einstein & Cie", "Dr.", "No. 1" and inside quoted
// speech — which is a claim checked without its subject.
const SENTENCE_BOUNDARY_RE = /(?<=[.!?…]["'”’»)\]]*)\s+(?=[\p{Lu}\p{Lt}\d"'(«„“‘])/gu;

// 1. The period ends an abbreviation, not the sentence. Matched against the
//    word before the period, lowercased. Any single letter also counts (an
//    initial — "J. R. R. Tolkien", "А. С. Пушкин" — or a one-letter
//    abbreviation: b., c., p., v., г., с., д.), as does a dotted run like
//    "U.S", "e.g", "т.е" or "J.-C". Sentence endings lost to this rule are the
//    better failure: two sentences checked together, rather than one checked
//    without its subject.
//
//    "etc." is deliberately absent: it ends sentences as often as not.
const SENTENCE_ABBREVIATIONS = new Set([
    // en
    'mr', 'mrs', 'ms', 'dr', 'prof', 'st', 'mt', 'ft', 'jr', 'sr', 'no', 'nos', 'vol', 'vols',
    'fig', 'figs', 'ed', 'eds', 'ca', 'cf', 'approx', 'gen', 'col', 'lt', 'sgt', 'capt',
    'cmdr', 'adm', 'gov', 'sen', 'sens', 'rep', 'reps', 'rev', 'hon', 'pres', 'inc', 'ltd',
    'co', 'corp', 'bros', 'vs', 'op', 'pp', 'ch', 'esp', 'est', 'lit',
    // fr
    'mme', 'mlle', 'mm', 'mgr', 'ste', 'av', 'apr', 'env', 'chap', 'coll', 'éd',
    // es
    'sra', 'srta', 'dra', 'dña', 'ud', 'uds', 'gral', 'avda', 'pág', 'págs', 'núm', 'ej',
    // ru
    'гг', 'ул', 'пр', 'просп', 'пер', 'пл', 'пос', 'дер', 'им', 'см', 'ср', 'др', 'род',
    'ум', 'рис', 'стр', 'тыс', 'млн', 'млрд', 'руб', 'коп', 'св', 'акад', 'проф', 'ген',
    'англ', 'нем', 'фр', 'франц', 'лат', 'ивр', 'греч', 'араб', 'итал', 'исп', 'кит', 'яп',
    'обл', 'оз', 'вв', 'нар', 'арт', 'чел', 'кв', 'км', 'га', 'гос',
]);

// The word immediately before a period at `end` (exclusive): letters, with
// internal periods or hyphens ("U.S", "J.-C").
const WORD_BEFORE_PERIOD_RE = /[\p{L}\p{M}]+(?:[.-]+[\p{L}\p{M}]+)*$/u;

function endsWithAbbreviation(text, periodIndex) {
    const before = text.slice(Math.max(0, periodIndex - 40), periodIndex);
    const match = WORD_BEFORE_PERIOD_RE.exec(before);
    if (!match) return false;
    const preceding = before.slice(0, match.index);
    // "1st." or "5th." is a number, not an abbreviation, whatever its letters.
    if (/\d$/.test(preceding)) return false;
    const word = match[0].toLowerCase();
    // An initial stands on its own; "1.5 °C." is a unit ending a sentence.
    if ([...word].length === 1) return !preceding || /[\s(\["'«„“‘]$/u.test(preceding);
    // Periods inside the word, not hyphens: "U.S" or "J.-C", but not "trade-offs".
    if (word.includes('.')) return true;
    return SENTENCE_ABBREVIATIONS.has(word);
}

// 2. The boundary falls inside a quotation: `the boy "had worked through the
//    whole book. … Soon the flight of his mathematical genius was so high I
//    could not follow."` is one sentence. Only quotations that close count,
//    so a claim cut off mid-quote still splits; and a "quotation" longer than
//    QUOTE_SPAN_MAX is more likely two stray marks (inch signs) than speech.
//    Single quotes are ignored: ’ and ' are apostrophes far more often.
const QUOTE_CLOSERS = { '“': '”', '„': '“', '«': '»', '"': '"' };
const QUOTE_SPAN_MAX = 1000;

function quotedSpans(text) {
    const spans = [];
    const open = [];
    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const top = open[open.length - 1];
        if (top && ch === top.close) {
            open.pop();
            if (i - top.at <= QUOTE_SPAN_MAX) spans.push([top.at, i]);
        } else if (ch in QUOTE_CLOSERS) {
            open.push({ at: i, close: QUOTE_CLOSERS[ch] });
        }
    }
    return spans;
}

// An ellipsis with a space before it (" ... ", " … ") marks words left out of
// a quotation, not the end of a sentence.
const SPACED_ELLIPSIS_RE = /\s(?:\.{3}|…)$/u;

// Splits `text` into sentences, trimmed, empty pieces dropped. Returns
// [text.trim()] when there is no boundary.
function splitSentences(text) {
    if (!text) return [];
    const spans = quotedSpans(text);
    const pieces = [];
    let start = 0;
    for (const match of text.matchAll(SENTENCE_BOUNDARY_RE)) {
        const at = match.index;
        if (SPACED_ELLIPSIS_RE.test(text.slice(Math.max(0, at - 4), at))) continue;
        if (text[at - 1] === '.' && endsWithAbbreviation(text, at - 1)) continue;
        if (spans.some(([open, close]) => open < at && at < close)) continue;
        pieces.push(text.slice(start, at));
        start = at;
    }
    pieces.push(text.slice(start));
    return pieces.map(p => p.trim()).filter(Boolean);
}

// Returns just the final sentence of `text` — the sentence immediately
// preceding wherever `text` ends. Used for the batch pipeline's stricter
// claim scope (see extractClaimText's `scope` option); returns the whole
// string unchanged if no sentence boundary is found.
function lastSentence(text) {
    if (!text) return text;
    const sentences = splitSentences(text);
    return sentences.length ? sentences[sentences.length - 1] : text.trim();
}

// Claims shorter than this are not a checkable statement: a bare name at the
// start of a list item ("R. Sankar[9] - ..."), a lone date, a stray bullet.
const MIN_CLAIM_LENGTH = 10;

// Reason code for a citation that was skipped because the text preceding it is
// too short to check. Carried as `skipReason` on collectCitations() entries and
// as `reasonType` on a SKIPPED verdict (core/verdicts.js), so a skipped
// citation is recorded and visible rather than silently dropped.
const CLAIM_TOO_SHORT = 'claim_too_short';

function isClaimTooShort(claimText, minLength = MIN_CLAIM_LENGTH) {
    return !claimText || claimText.trim().length < minLength;
}

// `splitLastSentence` narrows the claim under scope 'sentence'. The default is
// lastSentence() above, which is what the userscript uses; the batch pipeline
// injects a sentencex-backed splitter (service/sentences.js) that knows each
// language's abbreviations, so "А. С. Пушкин" or "Dr. Smith" isn't cut in two.
// It is injected rather than imported because sentencex is a native Node
// module and this file also runs in the browser, inlined into main.js.
// Where a citation's claim lies in the page: the text between `startAfter`
// (the previous citation that cites something else, or null for the start of
// the container) and `endBefore` (the citation itself), within `root`. Null
// when the citation is in no container, or is not in a .reference wrapper.
// extractClaimText() reads its claim from here, and the userscript highlights
// the same span, so the two can never disagree about what the claim is.
function claimBounds(refElement) {
    const container = refElement.closest('p, li, td, div, section');
    const currentRef = refElement.closest('.reference');
    if (!container || !currentRef) return null;

    // Find all references in the same container
    const refsInContainer = Array.from(container.querySelectorAll('.reference'));
    const currentIndexInContainer = refsInContainer.indexOf(currentRef);

    let claimStartNode = null;

    if (currentIndexInContainer > 0) {
        // Walk backwards through the consecutive same-claim run; the boundary
        // is the first previous ref that has actual text between it and its
        // successor (i.e. it cites a different claim).
        for (let i = currentIndexInContainer - 1; i >= 0; i--) {
            const prevRef = refsInContainer[i];
            const nextRef = refsInContainer[i + 1] || currentRef;
            if (hasTextBetween(prevRef, nextRef)) {
                claimStartNode = prevRef;
                break;
            }
        }
    }

    // From the boundary to the current reference. With no previous-ref
    // boundary, that means the whole container up to this point.
    return claimStartNode
        ? { startAfter: claimStartNode, endBefore: currentRef, root: commonAncestor(claimStartNode, currentRef) }
        : { startAfter: null, endBefore: currentRef, root: container };
}

function extractClaimText(refElement, { scope = 'paragraph', splitLastSentence = lastSentence } = {}) {
    const container = refElement.closest('p, li, td, div, section');
    if (!container) {
        return '';
    }

    // Get the current reference wrapper element
    const currentRef = refElement.closest('.reference');
    if (!currentRef) {
        // Fallback: return container text
        return container.textContent
            .replace(/\[\d+\]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    const bounds = claimBounds(refElement);
    let claimText = textBetween(bounds.startAfter, bounds.endBefore, bounds.root);

    // Clean up the text. Whitespace must be normalized BEFORE the marker
    // strip (Wikipedia's {{failed verification}} et al. use white-space:nowrap
    // and emit U+00A0 between the words, which the literal-space alternatives
    // in MAINTENANCE_MARKER_RE would otherwise fail to match) AND AFTER the
    // strip (removing a marker that had a leading/trailing space leaves a
    // double space behind).
    claimText = claimText
        .replace(/\[\d+\]/g, '')                 // Remove reference numbers like [1], [2]
        .replace(/\s+/g, ' ')                    // Normalize whitespace (incl. NBSP) so the marker regex matches
        .replace(MAINTENANCE_MARKER_RE, '')      // Remove maintenance markers like [failed verification]
        .replace(/\s+/g, ' ')                    // Collapse the gap left by the marker strip
        .trim();

    // Applied last, after the paragraph-scope text is settled — narrowing to
    // the final sentence is a separate concern from finding the claim's
    // boundary in the first place.
    //
    // There is deliberately no "too short, use the whole container instead"
    // fallback, here or above. There used to be one, from the first version
    // of main.js: a claim under MIN_CLAIM_LENGTH was replaced by the
    // container's full text. In a list item like
    //   "R. Sankar[9] - former Chief Minister of Kerala. First Congress ..."
    // the text before [9] is just "R. Sankar", so the claim became the whole
    // bullet — including everything *after* the citation — and sentence scope
    // then kept only the last sentence, which is the one furthest from [9].
    // A claim is only ever text that precedes its citation. When that text is
    // too short to be a claim, callers skip the citation and say so (see
    // isClaimTooShort() and CLAIM_TOO_SHORT) rather than guess.
    if (scope === 'sentence') {
        claimText = splitLastSentence(claimText);
    }

    return claimText;
}

// --- core/sections.js ---
// Resolves which article section a citation lives in, for the "Edit Section"
// link (?action=edit&section=N).
//
// The section index in that URL is MediaWiki's own index over the page's
// *wikitext*, assigned while parsing. Counting rendered headings in the DOM is
// a reimplementation of that numbering, and the two drift apart in both
// directions:
//
//   - Headings that render but consume no number of their own — a transcluded
//     heading (its edit link is `section=T-1`, pointing at the template), the
//     "Contents" <h2> that legacy skins put *inside* #mw-content-text, or a
//     heading injected by another gadget — make a naive count too high, so the
//     link opens a later section.
//   - Headings that are numbered but that a naive count misses — a level-1
//     `=Heading=` when the selector starts at h2, or anything MediaWiki
//     numbered that the skin did not render inside #mw-content-text — make the
//     count too low, so the link opens an earlier section.
//
// MediaWiki already publishes the correct answer next to every heading it
// rendered: the `[edit]` link carries `section=N`. Read that instead of
// re-deriving it. Counting only survives as a fallback for pages that render
// no edit links at all (__NOEDITSECTION__).

const SECTION_HEADING_SELECTOR = 'h1, h2, h3, h4, h5, h6';
// Both the source and VisualEditor edit links carry the index; either will do.
const SECTION_PARAM_RE = /[?&]section=([^&#]+)/;
const SECTION_DOCUMENT_POSITION_FOLLOWING = 4;

function sectionContentRoot(doc) {
    return doc.getElementById('mw-content-text');
}

// Headings that precede `el` in document order, nearest last.
function sectionHeadingsBefore(el, root) {
    const before = [];
    for (const heading of root.querySelectorAll(SECTION_HEADING_SELECTOR)) {
        if (heading.compareDocumentPosition(el) & SECTION_DOCUMENT_POSITION_FOLLOWING) {
            before.push(heading);
        } else {
            break;
        }
    }
    return before;
}

// The section index MediaWiki assigned to a heading, or null when the heading
// carries no usable edit link. `T-` prefixed indices belong to a transcluded
// template, not to this page, so they count as unusable — the caller walks
// further back to the page section that contains the transclusion.
function sectionIndexOfHeading(heading) {
    // MW 1.43+ wraps the <h2> and its edit link in <div class="mw-heading">;
    // older output keeps the .mw-editsection span inside the heading itself.
    const scope = heading.closest('.mw-heading') || heading;
    for (const link of scope.querySelectorAll('.mw-editsection a[href]')) {
        const match = SECTION_PARAM_RE.exec(link.getAttribute('href') || '');
        if (!match) continue;
        const index = Number.parseInt(decodeURIComponent(match[1]), 10);
        if (Number.isInteger(index) && index > 0) return index;
    }
    return null;
}

// Returns MediaWiki's section index for the section containing refElement, or
// 0 for the lead (and for anything we cannot resolve — callers omit the
// section parameter on 0, which edits the whole page rather than the wrong
// part of it).
function findSectionNumber(refElement, doc = refElement && refElement.ownerDocument) {
    return findSection(refElement, doc).index;
}

// The heading's anchor: the id MediaWiki gave it (on the <hN> itself since
// MW 1.43 and in Parsoid output; on an inner .mw-headline span before that).
function sectionAnchorOfHeading(heading) {
    if (!heading) return null;
    if (heading.id) return heading.id;
    const headline = heading.querySelector('.mw-headline[id]');
    return headline ? headline.id : null;
}

// findSectionNumber() plus the anchor of the heading the index was read from,
// so a caller can find the same section again in a newer revision. The index
// is only valid for the revision on screen: an edit adding a section above
// this one shifts it, and the edit form always opens the latest revision.
function findSection(refElement, doc = refElement && refElement.ownerDocument) {
    const none = { index: 0, anchor: null };
    if (!refElement || !doc) return none;
    const root = sectionContentRoot(doc);
    if (!root) return none;

    const before = sectionHeadingsBefore(refElement, root);
    if (before.length === 0) return none;

    let sawEditLink = false;
    for (let i = before.length - 1; i >= 0; i--) {
        const index = sectionIndexOfHeading(before[i]);
        if (index !== null) return { index, anchor: sectionAnchorOfHeading(before[i]) };
        if ((before[i].closest('.mw-heading') || before[i]).querySelector('.mw-editsection')) {
            // A heading with an edit link we deliberately skipped (transcluded,
            // `section=T-n`). Keep walking; the page's own enclosing section is
            // the right target.
            sawEditLink = true;
        }
    }

    // No heading above this citation carries an index. Either the page
    // suppresses edit links entirely or the skin renders them somewhere we
    // don't recognise — fall back to the ordinal count, which is right on the
    // common case of a page whose headings map 1:1 onto its wikitext sections.
    if (sawEditLink) return none;
    const counted = before.filter(h => h.tagName !== 'H1');
    return counted.length === 0
        ? none
        : { index: counted.length, anchor: sectionAnchorOfHeading(counted[counted.length - 1]) };
}

// The index of the section with this anchor in another revision's section
// list (the API's action=parse&prop=sections), or null when no section of the
// page itself has it — the heading was renamed or removed, or only a
// transcluded template carries it (index `T-n`).
function sectionIndexForAnchor(sections, anchor) {
    if (!anchor || !Array.isArray(sections)) return null;
    for (const s of sections) {
        if (s && s.anchor === anchor && /^\d+$/.test(String(s.index))) {
            const index = Number(s.index);
            if (index > 0) return index;
        }
    }
    return null;
}

// Debug aid: pairs every heading in the article body with the index a naive
// ordinal count would give it and the index MediaWiki actually assigned, so a
// divergence can be located on a specific page.
function auditSectionNumbering(doc) {
    const root = sectionContentRoot(doc);
    if (!root) return [];
    let counted = 0;
    return Array.from(root.querySelectorAll(SECTION_HEADING_SELECTOR)).map(heading => {
        if (heading.tagName !== 'H1') counted++;
        const actual = sectionIndexOfHeading(heading);
        return {
            text: (heading.textContent || '').replace(/\s*\[\s*edit\s*\]\s*$/i, '').trim(),
            tag: heading.tagName,
            counted,
            actual,
            matches: actual === counted,
        };
    });
}

// --- core/citations.js ---
// Collects every citation in an article, with adjacent-group metadata attached.
//
// Extracted from main.js's collectAllCitations()/attachGroupMetadata() so the
// userscript, the CLI, and the Toolforge batch runner share one implementation
// rather than each re-deriving "what are the citations on this page".
//
// The caller supplies the root to search, because the two HTML sources differ:
// the userscript scopes to `#mw-content-text` (the MediaWiki skin's content
// container), while Parsoid REST HTML has no such wrapper and the document
// itself is the root.


// Defined in core/claim.js; re-exported here because this is where callers
// have always imported it from.


// Returns the fragment id a footnote anchor points at, or null if the href
// isn't a footnote link.
//
// The two HTML sources render the same anchor differently:
//   browser DOM   href="#cite_note-1"
//   Parsoid REST  href="./Article_title#cite_note-1"
// main.js's original guard was `href.startsWith('#')`, which is correct for the
// browser and rejects *every* citation in Parsoid output. Keying on the
// fragment covers both.
function refIdFromHref(href) {
    if (!href) return null;
    const hashIndex = href.indexOf('#');
    if (hashIndex === -1) return null;
    const refId = href.slice(hashIndex + 1);
    return refId || null;
}

// Recovers a named <ref name="..."> from its rendered footnote id, when the
// citation came from one. MediaWiki's Cite extension renders a *named* ref's
// footnote id as `cite_note-<name>-<n>` — <name> being the ref's `name`
// attribute, sanitized for HTML-id use (Sanitizer::escapeIdForAttribute:
// spaces become underscores, and so on), and <n> a global reference counter
// unrelated to the name, shared across every occurrence of that same named
// ref. An *unnamed* ref renders as plain `cite_note-<n>`, with no name
// segment to recover — refId already gives us that whole footnote id
// (refIdFromHref reads it off the same href this function's caller does), so
// no extra DOM access is needed to try to recover one.
//
// The recovered value is the *sanitized* id-safe form, not necessarily
// byte-identical to the wikitext attribute (an underscore may have been a
// space) — acceptable per CLAUDE.md: "ref_name... display only; NOT an
// identifier". Works identically on browser-skin and Parsoid REST HTML: Cite
// renders this id the same way on both, unlike the URL/page-number
// extraction in core/urls.js, which does differ between the two sources.
function refNameFromNoteId(refId) {
    const match = /^cite_note-(.+)-\d+$/.exec(refId || '');
    return match ? match[1] : null;
}

// A sub-reference (<ref name="X" details="p. 5" />, see core/urls.js's
// subreferenceParent) renders its own footnote with a plain `cite_note-<n>`
// id, so the name lives only on the main reference's <li> — which Parsoid
// gives a `cite_note-X-<n>` id and the legacy parser, when nothing cites the
// main ref directly, no id at all. Null in that last case.
function refNameForFootnote(refId, doc) {
    const own = refNameFromNoteId(refId);
    if (own) return own;
    const mainRef = subreferenceParent(doc && doc.getElementById(refId));
    return mainRef ? refNameFromNoteId(mainRef.id) : null;
}

const DOCUMENT_FRAGMENT_NODE = 11;

// getElementById over an index built once. A Document keeps such an index
// itself; under JSDOM a DocumentFragment doesn't, and walks the whole article
// on every call. Extraction makes about four calls per citation, so a list
// article took a minute at 742 citations and, at 6,019, ran the 2 GiB nightly
// pick out of memory (2026-12-26). The first element with an id wins, as in
// getElementById.
function indexById(fragment) {
    const byId = new Map();
    for (const el of fragment.querySelectorAll('[id]')) {
        if (!byId.has(el.id)) byId.set(el.id, el);
    }
    return { getElementById: id => byId.get(id) ?? null };
}

function collectCitations(root, { minClaimLength = MIN_CLAIM_LENGTH, claimScope = 'paragraph', splitLastSentence } = {}) {
    if (!root) return [];
    // Document and DocumentFragment both answer getElementById directly and
    // must be used as-is: a DocumentFragment's .ownerDocument is a separate,
    // empty shell document that does not contain the fragment's own content,
    // so getElementById on it never finds anything even though the id exists
    // right there in the fragment. A plain Element has no getElementById of
    // its own, so that case still needs its owning document.
    const doc = root.nodeType === DOCUMENT_FRAGMENT_NODE ? indexById(root)
        : typeof root.getElementById === 'function' ? root : root.ownerDocument;

    // What a footnote says doesn't depend on which marker points at it, and
    // reading it means cloning it, backlinks included. So once per footnote:
    // one cited 2,000 times carries 2,000 backlinks.
    const footnotes = new Map();
    const readFootnote = (refElement, refId) => {
        let read = footnotes.get(refId);
        if (!read) {
            read = {
                refName: refNameForFootnote(refId, doc),
                url: extractReferenceUrl(refElement, doc),
                pageNum: extractPageNumber(refElement, doc),
                // The footnote as the editor reads it (title, publication,
                // author, date), for the verification prompt: without it the
                // model can't tell a claim "in the Handelszeitung" is sourced
                // to handelszeitung.ch, or that "on Thursday" is the article's
                // own dateline. Null when the footnote can't be found.
                referenceText: extractReferenceText(refElement, doc),
            };
            footnotes.set(refId, read);
        }
        return read;
    };

    const citations = [];
    for (const refElement of root.querySelectorAll('.reference a')) {
        const refId = refIdFromHref(refElement.getAttribute('href'));
        if (!refId) continue;

        const claimText = extractClaimText(refElement, { scope: claimScope, splitLastSentence });

        const { refName, url, pageNum, referenceText } = readFootnote(refElement, refId);

        citations.push({
            refElement,
            refId,
            refName,
            citationNumber: refElement.textContent.replace(/[\[\]]/g, '').trim(),
            claimText,
            url,
            pageNum,
            referenceText,
            // A citation whose preceding text is too short to be a claim is
            // kept and flagged, not dropped: it used to be silently skipped
            // here, which made it invisible in both the userscript report and
            // the batch CSV. Every consumer checks this before fetching or
            // calling a model, and records a SKIPPED result instead.
            skipReason: isClaimTooShort(claimText, minClaimLength) ? CLAIM_TOO_SHORT : null,
        });
    }

    attachGroupMetadata(citations);
    return citations;
}

// Every citation in a contiguous run of refs attached to the same claim shares
// a groupId, groupSize and groupCitationNumbers list; groupIndex is the
// citation's 0-based position within its group. Mutates the passed array's
// entries in place, matching main.js's original contract.
function attachGroupMetadata(citations) {
    // Key by the <sup class="reference"> wrapper element, not refId: named refs
    // (e.g. {{r|Foo}} cited twice) share the same cite_note href, so a
    // refId-keyed map collides and the second occurrence overwrites the first.
    // Wrapper elements are unique per occurrence.
    const byWrapper = new Map();
    for (const c of citations) {
        const wrapper = c.refElement.closest('.reference');
        if (wrapper) byWrapper.set(wrapper, c);
    }

    const visited = new Set();
    // Group ids handed out so far. A wrapper's id is normally unique per
    // occurrence (cite_ref-X-Y), but old-style footnote templates ({{ref}} /
    // {{note}} on ruwiki) render every marker for one note with the same
    // id="ref_1", so separate claims would share a group id. Seen on
    // «Балтиец (вагон метро)» in the 2026-10 ruwiki batch: eight table-cell
    // claims under one id.
    const usedGroupIds = new Set();
    for (const citation of citations) {
        if (visited.has(citation)) continue;

        const groupCitations = [];
        for (const wrapper of getCitationGroup(citation.refElement)) {
            const c = byWrapper.get(wrapper);
            if (c) groupCitations.push(c);
        }
        if (groupCitations.length === 0) continue;

        // Use the first wrapper's id (cite_ref-X-Y, unique per occurrence) as
        // the group id so two groups whose first member is the same named
        // source — e.g. "[3][4]" and a separate "[3][5]" later in the article —
        // don't collide on the data-group-id used by the report renderer.
        const firstWrapper = groupCitations[0].refElement.closest('.reference');
        const baseGroupId = (firstWrapper && firstWrapper.id) || groupCitations[0].refId;
        let groupId = baseGroupId;
        for (let n = 2; usedGroupIds.has(groupId); n++) groupId = `${baseGroupId}~${n}`;
        usedGroupIds.add(groupId);
        const groupCitationNumbers = groupCitations.map(c => c.citationNumber);

        groupCitations.forEach((c, idx) => {
            c.groupId = groupId;
            c.groupSize = groupCitations.length;
            c.groupIndex = idx;
            c.groupCitationNumbers = groupCitationNumbers;
            visited.add(c);
        });
    }
}

// --- core/article-context.js ---
// Where in the article a citation sits: its section heading, the paragraph
// around it, and the article's categories.
//
// Consumed by the severity pass (core/severity.js), which needs this context to
// judge whether the unsupported part of a claim is central — the batch pipeline
// cuts claims down to one sentence, and a sentence alone doesn't show what it
// is doing in the article. See
// docs/design-plans/2026-09-24-severity-ranking-for-flagged-claims.md.
//
// Deliberately separate from core/citations.js rather than more fields on
// collectCitations(): most callers never need it, and it costs a pass over the
// whole document. Inlined into main.js too (scripts/sync-main.js), where only
// the opt-in severity ranking calls it.

// Paragraphs are context for the model, not evidence, and a few hundred tokens
// is plenty to see what a sentence is doing. A list item or table cell can be
// much longer than a prose paragraph, so this is a ceiling, not a typical size.
const MAX_PARAGRAPH_CHARS = 2000;

// The block a claim is read as part of. A citation in a list item or a table
// cell has no <p>, and the item or cell is the nearest equivalent.
const PARAGRAPH_SELECTOR = 'p, li, dd, td, th, caption, blockquote';

// h1 is left out on purpose: in the browser DOM it is the page title, which
// sits outside #mw-content-text anyway, and Parsoid output has none.
const HEADING_SELECTOR = 'h2, h3, h4, h5, h6';

function cleanText(text) {
    return text.replace(/\s+/g, ' ').trim();
}

// Heading text without the "[edit]" link the browser skin puts inside or
// beside it. Parsoid headings carry no edit link, so this is a no-op there.
function headingText(heading) {
    const clone = heading.cloneNode(true);
    for (const el of clone.querySelectorAll('.mw-editsection')) el.remove();
    return cleanText(clone.textContent);
}

// What never counts as paragraph prose: footnote markers ("[12]"), edit
// links, and the same non-prose core/claim.js skips in claim text —
// TemplateStyles <style> blocks (ru.wikipedia's {{Когда?}} puts one mid-
// sentence) and .noprint inline maintenance templates ([citation needed]).
// Not named NON_PROSE_SELECTOR like core/claim.js's narrower list: both files
// are inlined into one scope in main.js.
const PARAGRAPH_NOISE_SELECTOR = '.reference, .mw-ref, .mw-editsection, style, script, link, .noprint, .ts-fix-template';

function paragraphText(block, maxChars) {
    const clone = block.cloneNode(true);
    for (const el of clone.querySelectorAll(PARAGRAPH_NOISE_SELECTOR)) el.remove();
    const text = cleanText(clone.textContent);
    if (!text) return null;
    return text.length > maxChars ? `${text.slice(0, maxChars).trimEnd()}…` : text;
}

/**
 * Adds `sectionTitle` and `paragraphText` to each citation from
 * collectCitations(), in place.
 *
 * `sectionTitle` is the heading path to the citation ("Career > Music"),
 * or null in the lead — null is meaningful, since a lead sentence summarizes
 * the body and is often sourced there instead.
 *
 * One pass over the document, not a backwards search per citation: a
 * per-citation walk to the nearest heading is O(section) each, and the
 * browser DOM has no <section> wrappers, so a long flat article would make
 * this quadratic — the trap core/claim.js's header describes. querySelectorAll
 * returns matches in document order, so headings and citation markers come
 * back interleaved and the current heading is simply the last one seen.
 */
function attachArticleContext(citations, root, { maxParagraphChars = MAX_PARAGRAPH_CHARS } = {}) {
    if (!root || citations.length === 0) return citations;

    const byRef = new Map(citations.map(c => [c.refElement, c]));
    // Index = heading level - 2, so path[0] is the h2.
    const path = [];
    const paragraphCache = new Map();

    for (const el of root.querySelectorAll(`${HEADING_SELECTOR}, .reference a`)) {
        if (/^H[2-6]$/.test(el.tagName)) {
            // Old Vector puts a "Contents" h2 inside the table of contents.
            if (el.closest('.toc, #toc')) continue;
            const level = Number(el.tagName[1]) - 2;
            path.length = level;
            path[level] = headingText(el);
            continue;
        }

        const citation = byRef.get(el);
        if (!citation) continue;

        // A skipped level (h2 then h4) leaves a hole; drop it rather than
        // printing "History >  > Detail".
        const title = path.filter(Boolean).join(' > ');
        citation.sectionTitle = title || null;

        const block = el.closest(PARAGRAPH_SELECTOR);
        if (!block) {
            citation.paragraphText = null;
        } else {
            // Several citations usually share one paragraph; clone it once.
            if (!paragraphCache.has(block)) paragraphCache.set(block, paragraphText(block, maxParagraphChars));
            citation.paragraphText = paragraphCache.get(block);
        }
    }

    // A citation the loop never reached (not under `root`) still gets the
    // fields, so consumers can rely on them being present.
    for (const c of citations) {
        if (!('sectionTitle' in c)) c.sectionTitle = null;
        if (!('paragraphText' in c)) c.paragraphText = null;
    }
    return citations;
}

/**
 * The article's categories, as names with spaces ("Living people"), from
 * Parsoid's category links:
 *
 *   <link rel="mw:PageProp/Category" href="./Category:Living_people#Smith">
 *
 * Read from the article HTML the pipeline already fetched, so a --titles-file
 * run gets them with no Wiki Replicas query. The namespace prefix is dropped
 * without being checked, because it is localized ("Категория:" on ruwiki).
 *
 * Parsoid only: the browser DOM renders categories outside #mw-content-text.
 */
function articleCategories(root) {
    if (!root) return [];
    const names = new Set();
    for (const link of root.querySelectorAll('link[rel~="mw:PageProp/Category"]')) {
        const href = link.getAttribute('href') || '';
        const target = href.replace(/^\.\//, '').split('#')[0];
        const colon = target.indexOf(':');
        if (colon === -1) continue;
        let name = target.slice(colon + 1);
        try {
            name = decodeURIComponent(name);
        } catch {
            // Leave a malformed escape as-is rather than dropping the category.
        }
        name = name.replace(/_/g, ' ').trim();
        if (name) names.add(name);
    }
    return [...names];
}

// --- core/lead.js ---
// The lead section, its sentences, and the body it summarizes.
//
// A lead has a different sourcing standard from the body: per WP:LEADCITE a
// lead statement needs no citation of its own when the body covers it. So the
// lead gets a check of its own — every lead sentence against the body text
// (core/lead-check.js) — and lead citations' omission and partial verdicts are
// demoted rather than reported (isLeadDemotedVerdict, below). Design:
// docs/design-plans/2026-10-22-lead-checks.md.
//
// Works on both HTML shapes the tool sees, and on any of the three root shapes
// collectCitations() is called with:
//   Parsoid (batch)      <section data-mw-section-id="0"> is the lead; later
//                        sections are the body
//   browser skin         .mw-parser-output children before the first heading
//                        are the lead; the first heading starts the body
//
// Nothing here is Node-specific. Inlined into main.js (scripts/sync-main.js),
// so every top-level name carries a LEAD_ / lead / body prefix: the inlined
// modules share one scope there.


// The body sent with a lead check is capped like a source is: 100,000 chars
// is core/worker.js's WORKER_CONTENT_CAP, so a body under it is a prompt the
// providers already handle. Above it, sections are kept by relevance to the
// lead (articleBody) and the check is marked truncated.
const LEAD_BODY_MAX_CHARS = 100000;

// Lead blocks that hold no lead prose: the infobox (a summary too, with its
// own citations, checked as citations), images, hatnotes, navigation, and
// maintenance boxes. The lead check reads lead <p>s only.
const LEAD_NON_PROSE_CONTAINER = [
    'table', 'figure', 'blockquote', '.infobox', '.hatnote', '.sidebar', '.navbox', '.ambox',
    '.mbox-small', '.metadata', '.shortdescription', '.thumb', '.gallery', '.toc', '#toc',
].join(', ');

// Subtrees whose text is never prose: footnote markers, edit links,
// TemplateStyles CSS, and .noprint inline maintenance templates
// ([citation needed]) — the same things core/claim.js leaves out of a claim.
// Exported for core/uncited.js, which reads body paragraphs the same way.
const LEAD_TEXT_NOISE = '.reference, .mw-ref, .mw-editsection, style, script, link, meta, .noprint, .ts-fix-template';

// Footnote lists and bibliographies. Their text is never body.
//
// A footnote list says nothing about its section: short articles often put
// {{reflist}} straight under their last content section, with no heading of
// its own, and that section is body. A "Notes" or "References" section is
// dropped anyway, by name, or because nothing is left once its list is.
//
// A bibliography (.refbegin: Further reading, Sources, a list of works
// consulted) marks its section as an appendix when it is nearly all the
// section holds — fewer than BODY_APPENDIX_MAX_PROSE chars of anything else,
// an introductory line at most. That catches "Further reading" under any
// heading in any language, intro and subsections included.
const BODY_FOOTNOTE_LIST = '.reflist, .mw-references-wrap, ol.references';
const BODY_BIBLIOGRAPHY = '.refbegin';
const BODY_APPENDIX_MAX_PROSE = 300;

// Everything else that is on the page but is not body text.
const BODY_NOISE = `${LEAD_TEXT_NOISE}, .navbox, .metadata, .hatnote, .sidebar, .infobox, `
    + '.catlinks, .printfooter, .mw-empty-elt, .shortdescription';

// Appendix sections, by heading, for the five sidebar languages. Matched
// after lowercasing. A bibliography is also caught by BODY_BIBLIOGRAPHY; the names
// catch the ones that are lists of links (See also, External links).
//
// English "Bibliography" is deliberately absent: on enwiki it is as often a
// writer's list of works (body, and what a lead's "she wrote twelve novels"
// summarizes) as a list of sources, and a sources list is usually a .refbegin
// anyway. frwiki's and eswiki's are lists of sources by convention.
const LEAD_APPENDIX_HEADINGS = new Set([
    // en
    'see also', 'notes', 'references', 'footnotes', 'citations', 'sources', 'further reading',
    'external links', 'works cited', 'notes and references', 'references and notes',
    'explanatory notes', 'cited sources', 'general references',
    // ru
    'см. также', 'примечания', 'литература', 'ссылки', 'источники', 'комментарии', 'сноски',
    // fr
    'voir aussi', 'notes et références', 'références', 'bibliographie', 'liens externes',
    'articles connexes',
    // es
    'véase también', 'referencias', 'notas', 'bibliografía', 'enlaces externos', 'fuentes',
    // he
    'ראו גם', 'הערות שוליים', 'הערות', 'קישורים חיצוניים', 'לקריאה נוספת', 'מקורות',
]);

const BODY_BLOCK_ELEMENTS = new Set([
    'P', 'LI', 'DD', 'DT', 'TR', 'CAPTION', 'FIGCAPTION', 'BLOCKQUOTE', 'DIV', 'UL', 'OL', 'DL', 'TABLE',
]);

function isLeadHeading(el) {
    return /^H[2-6]$/.test(el.tagName) || el.classList.contains('mw-heading');
}

/**
 * Splits an article into its lead and body, as two lists of top-level
 * elements. The body is empty when the article has no headings.
 */
function splitLeadAndBody(root) {
    if (!root) return { lead: [], body: [] };
    const section0 = root.querySelector('section[data-mw-section-id="0"]');
    if (section0) {
        const body = [];
        for (let n = section0.nextElementSibling; n; n = n.nextElementSibling) body.push(n);
        return { lead: [section0], body };
    }
    const container = (typeof root.matches === 'function' && root.matches('.mw-parser-output'))
        ? root
        : (root.querySelector('.mw-parser-output') || root);
    const lead = [];
    const body = [];
    for (const child of container.children) {
        if (body.length === 0 && !isLeadHeading(child)) lead.push(child);
        else body.push(child);
    }
    return { lead, body };
}

// Text of `node` with LEAD_TEXT_NOISE subtrees left out, whitespace and
// maintenance markers cleaned the way core/claim.js cleans a claim.
function leadProseText(node) {
    let text = '';
    const walk = n => {
        for (const child of n.childNodes) {
            if (child.nodeType === 3) text += child.data;
            else if (child.nodeType === 1 && !child.matches(LEAD_TEXT_NOISE)) walk(child);
        }
    };
    walk(node);
    return text
        .replace(/\s+/g, ' ')
        .replace(MAINTENANCE_MARKER_RE, '')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * The lead's prose paragraphs, in order: lead <p>s outside the infobox,
 * tables, figures, hatnotes and the like, that hold any text.
 */
function leadParagraphs(root) {
    const blocks = [];
    for (const node of splitLeadAndBody(root).lead) {
        const candidates = node.matches('p') ? [node] : node.querySelectorAll('p');
        for (const p of candidates) {
            if (p.closest(LEAD_NON_PROSE_CONTAINER)) continue;
            if (leadProseText(p)) blocks.push(p);
        }
    }
    return blocks;
}

/**
 * Every lead sentence, in order: `{ index, paragraphIndex, text, block }`,
 * where `block` is the lead <p> it came from (for highlighting). Sentences
 * shorter than MIN_CLAIM_LENGTH are left out, as a claim that short is.
 *
 * `splitSentences` defaults to core/claim.js's; the batch pipeline injects
 * sentencex (service/sentences.js), as it does for sentence-scope claims.
 */
function leadSentences(root, { splitSentences: split = splitSentences, minLength = MIN_CLAIM_LENGTH } = {}) {
    const sentences = [];
    leadParagraphs(root).forEach((block, paragraphIndex) => {
        for (const text of split(leadProseText(block))) {
            if (text.length < minLength) continue;
            sentences.push({ index: sentences.length, paragraphIndex, text, block });
        }
    });
    return sentences;
}

/**
 * Sets `inLead` on each citation from collectCitations(): true when its
 * marker sits in a lead prose paragraph. Infobox citations, though in the
 * lead section, are false — demotion applies to lead prose only.
 */
function markLeadCitations(citations, root) {
    const blocks = new Set(leadParagraphs(root));
    for (const c of citations) {
        const p = c.refElement && c.refElement.closest('p');
        c.inLead = Boolean(p && blocks.has(p));
    }
    return citations;
}

function bodyHeadingText(heading) {
    const clone = heading.cloneNode(true);
    for (const el of clone.querySelectorAll('.mw-editsection')) el.remove();
    return clone.textContent.replace(/\s+/g, ' ').trim();
}

function bodySectionText(parts) {
    return parts.join('')
        .replace(MAINTENANCE_MARKER_RE, '')
        .split('\n')
        .map(line => line.replace(/[ \t ]+/g, ' ').trim())
        .filter(Boolean)
        .join('\n');
}

// The body's sections in document order: { level, heading, text, paragraphs }.
// One pass, walking the body's nodes; Parsoid's nested <section>s and the
// skin's flat markup come out the same, since headings are met in order.
// `paragraphs` are the section's own <p> elements, for core/uncited.js;
// articleBody() leaves them out, so the body it returns stays plain data.
function collectBodySections(nodes) {
    const sections = [];
    let current = null;
    const start = (level, heading) => {
        current = { level, heading, parts: [], paragraphs: [], hasBibliography: false };
        sections.push(current);
    };
    const walk = node => {
        if (node.nodeType === 3) {
            if (current) current.parts.push(node.data);
            return;
        }
        if (node.nodeType !== 1) return;
        if (/^H[2-6]$/.test(node.tagName)) {
            start(Number(node.tagName[1]), bodyHeadingText(node));
            return;
        }
        if (node.matches(BODY_BIBLIOGRAPHY)) {
            if (current) current.hasBibliography = true;
            return;
        }
        if (node.matches(BODY_FOOTNOTE_LIST)) return;
        if (node.matches(BODY_NOISE)) return;
        if (node.tagName === 'P' && current) current.paragraphs.push(node);
        for (const child of node.childNodes) walk(child);
        if (!current) return;
        if (BODY_BLOCK_ELEMENTS.has(node.tagName)) current.parts.push('\n');
        else if (node.tagName === 'TD' || node.tagName === 'TH') current.parts.push(' ');
    };
    for (const node of nodes) walk(node);

    // An appendix takes its subsections with it: "Further reading > Books".
    const kept = [];
    let appendixLevel = null;
    for (const s of sections) {
        if (appendixLevel !== null && s.level > appendixLevel) continue;
        appendixLevel = null;
        const text = bodySectionText(s.parts);
        const bibliography = s.hasBibliography && text.length < BODY_APPENDIX_MAX_PROSE;
        if (bibliography || LEAD_APPENDIX_HEADINGS.has(s.heading.toLowerCase())) {
            appendixLevel = s.level;
            continue;
        }
        if (text) kept.push({ level: s.level, heading: s.heading, text, paragraphs: s.paragraphs });
    }
    return kept;
}

function bodySectionBlock(s) {
    const bar = '='.repeat(s.level);
    return `${bar} ${s.heading} ${bar}\n${s.text}`;
}

function leadWords(text) {
    return new Set((text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || []));
}

/**
 * The article body, as the text a lead check reads:
 *
 *   { text, sections: [{ level, heading, text }], chars, totalChars, truncated }
 *
 * `text` is every kept section under a wikitext-style heading line
 * ("== Early life =="), so the model can name the section its quote came
 * from. The lead is never part of it — every lead sentence would support
 * itself — nor are reference lists, navigation, or appendix sections.
 *
 * Over `maxChars`, see fitBody().
 */
function articleBody(root, { maxChars = LEAD_BODY_MAX_CHARS, leadText = '' } = {}) {
    const sections = collectBodySections(splitLeadAndBody(root).body)
        .map(({ level, heading, text }) => ({ level, heading, text }));
    return fitBody(sections, { maxChars, leadText });
}

/**
 * The body's prose paragraphs, in order: `{ block, sectionTitle }`, where
 * `block` is the <p> and `sectionTitle` the heading of the section it is in.
 * The same body articleBody() reads (no appendix sections, navigation or
 * reference lists), and only <p>s outside tables, figures, quotations and
 * the like, as for lead prose. Empty when the article has no headings.
 */
function bodyParagraphs(root) {
    const paragraphs = [];
    for (const section of collectBodySections(splitLeadAndBody(root).body)) {
        for (const block of section.paragraphs) {
            if (!block.closest(LEAD_NON_PROSE_CONTAINER)) paragraphs.push({ block, sectionTitle: section.heading });
        }
    }
    return paragraphs;
}

/**
 * Fits body sections into `maxChars`, in articleBody()'s shape. Whole
 * sections are kept by how many of the lead's words (`leadText`, 4+ letters)
 * they contain, then put back in article order, and `truncated` is set:
 * absence is then discounted, as on a truncated source. A single section
 * larger than the whole budget keeps its start.
 *
 * Separate from articleBody() so the lead check can shrink a body a model
 * rejected as too long (core/lead-check.js) without the article's DOM.
 */
function fitBody(sections, { maxChars = LEAD_BODY_MAX_CHARS, leadText = '' } = {}) {
    const blocks = sections.map(bodySectionBlock);
    const full = blocks.join('\n\n');
    if (full.length <= maxChars) {
        return { text: full, sections, chars: full.length, totalChars: full.length, truncated: false };
    }

    const wanted = leadWords(leadText);
    const ranked = sections
        .map((s, i) => {
            const words = leadWords(s.text);
            let score = 0;
            for (const w of wanted) if (words.has(w)) score++;
            return { i, score };
        })
        .sort((a, b) => (b.score - a.score) || (a.i - b.i));

    const keep = new Set();
    let used = 0;
    for (const { i } of ranked) {
        const cost = blocks[i].length + 2;
        if (used + cost > maxChars) continue;
        keep.add(i);
        used += cost;
    }
    let kept = sections.filter((_, i) => keep.has(i));
    let text = kept.map(bodySectionBlock).join('\n\n');
    if (kept.length === 0 && sections.length > 0) {
        const top = sections[ranked[0].i];
        kept = [{ ...top, text: top.text.slice(0, Math.max(0, maxChars - top.heading.length - 20)) }];
        text = bodySectionBlock(kept[0]);
    }
    return { text, sections: kept, chars: text.length, totalChars: full.length, truncated: true };
}

/**
 * Whether a lead citation's verdict is demoted rather than reported:
 * PARTIALLY SUPPORTED, or NOT SUPPORTED as an omission.
 *
 * Crediting a lead citation with the summary around it — the claim it gets
 * spans uncited summary sentences its source was never meant to cover —
 * always comes back as "the source doesn't mention it", never as a
 * contradiction. In the lead the standard is "the body covers it", which the
 * lead check judges, so these verdicts are shown apart and not counted.
 * A contradiction, SOURCE UNAVAILABLE, or a NOT SUPPORTED with no
 * reason_type is reported as anywhere else.
 *
 * Callers apply it only to citations in lead prose (markLeadCitations), and
 * only where a lead check runs: demoting without one hides a real failure
 * with nothing to replace it.
 */
function isLeadDemotedVerdict(verdict, reasonType) {
    const v = canonicalizeVerdict(verdict);
    if (v === VERDICTS.PARTIALLY_SUPPORTED) return true;
    return v === VERDICTS.NOT_SUPPORTED && String(reasonType || '').toLowerCase() === 'omission';
}

// --- core/uncited.js ---
// Uncited sentences: the body text no citation covers.
//
// Every prose sentence is checked by exactly one of three things:
//
//   a citation follows it in its paragraph   its source   (core/prompts.js)
//   it is in the lead                        the body     (core/lead-check.js)
//   neither                                  the model's general knowledge
//                                                         (core/uncited-check.js)
//
// This module finds the third group. Design:
// docs/design-plans/2026-10-23-uncited-text-check.md.
//
// The rule, in one sentence: **a sentence counts as cited when a citation
// marker sits in it or anywhere after it in the same paragraph.** So the
// uncited text of a paragraph is the run of whole sentences after the one
// holding its last marker, or the whole paragraph when it has none. That is
// Wikipedia's own reading of a paragraph-final citation (it may cover the
// sentences before it), and it is fixed by the page alone: unlike the claim
// scope, no user setting moves it, so one result serves every scope and can
// be cached per revision. A sentence with a marker mid-way ("X, according to
// Smith,[1] was the largest") is cited: the citation is in it, and the words
// after the marker are not a sentence an editor would read on their own.
//
// The lead is left out when the article has a body: the lead check reads every
// lead sentence against the body, cited or not. An article with no headings
// has no body and so no lead check, and there its paragraphs are read here
// instead, so that no prose is left to nothing.
//
// Nothing here is Node-specific: it is inlined into main.js
// (scripts/sync-main.js), so top-level names carry an UNCITED_ / uncited
// prefix for that shared scope.


// Sentences checked per article, at most. A poorly sourced article can hold
// hundreds of uncited sentences, and each one costs model time while the
// check only ever reports a few (UNCITED_MAX_FINDINGS in uncited-check.js).
// The first ones in article order are kept; `capped` records that the rest
// were left out.
const UNCITED_MAX_SENTENCES = 150;

// The opening paragraph goes with every call so the model knows what the
// article is about. A first paragraph is usually a few hundred characters;
// this is a ceiling.
const UNCITED_OPENING_MAX_CHARS = 1000;

// A citation marker: what core/claim.js treats as a claim boundary.
const UNCITED_MARKER = '.reference';

// A sentence ending in a colon introduces what follows it: "Awards that she
// received include:", "Eiffel said:". The list or quotation after it is not
// part of the paragraph, and it is where the citation usually is, so the
// lead-in is left out rather than read as an uncited claim. On the
// 2026-10-23 sample (six enwiki articles), 20 of 120 uncited sentences were
// lead-ins like these.
const UNCITED_LEAD_IN_RE = /[:：]\s*$/u;

function uncitedClean(text) {
    return text
        .replace(/\s+/g, ' ')
        .replace(MAINTENANCE_MARKER_RE, '')
        .replace(/\s+/g, ' ')
        .trim();
}

// The paragraph's prose text, cleaned as a lead sentence is (core/lead.js),
// and `citedChars`: how much of that text comes before its last citation
// marker (0 when there is none). Cleaning a prefix gives a prefix of the
// cleaned whole, so `citedChars` is an offset into `text`.
//
// A walk, never a DOM Range: Range boundary checks are O(document) under
// JSDOM (see CLAUDE.md, "Claim extraction must not use DOM Range").
function uncitedParagraphText(block) {
    let raw = '';
    let lastMarkerAt = -1;
    const walk = node => {
        for (const child of node.childNodes) {
            if (child.nodeType === 3) {
                raw += child.data;
            } else if (child.nodeType === 1) {
                if (child.matches(UNCITED_MARKER)) lastMarkerAt = raw.length;
                else if (!child.matches(LEAD_TEXT_NOISE)) walk(child);
            }
        }
    };
    walk(block);
    const text = uncitedClean(raw);
    const citedChars = lastMarkerAt < 0 ? 0 : uncitedClean(raw.slice(0, lastMarkerAt)).length;
    return { text, citedChars };
}

function uncitedOpening(root) {
    const first = leadParagraphs(root)[0];
    if (!first) return '';
    const { text } = uncitedParagraphText(first);
    return text.length > UNCITED_OPENING_MAX_CHARS
        ? `${text.slice(0, UNCITED_OPENING_MAX_CHARS).trimEnd()}…`
        : text;
}

/**
 * Every uncited body sentence, in article order:
 *
 *   {
 *     sentences:  [{ index, paragraphIndex, sectionTitle, text, start }],
 *     paragraphs: [{ index, sectionTitle, text, block }],
 *     opening,    // the lead's first paragraph, for context ('' with no body)
 *     total,      // uncited sentences found, before the cap
 *     capped,     // true when total > maxSentences
 *     usesLead,   // true for an article with no headings: its lead was read
 *     stats,      // what was read, for an editor checking the rule: see below
 *   }
 *
 * `stats` counts everything read, not only what is kept: `paragraphs` (prose
 * paragraphs read), `sentences` (all of their sentences), and how those split
 * into `cited` (a marker in or after it), `short` (under `minLength`),
 * `leadIns` (ending in a colon) and `uncited` (the rest, = `total`).
 *
 * `paragraphs` holds only paragraphs with an uncited sentence; `text` is the
 * whole paragraph (citation markers left out) and each sentence's `start` is
 * its offset there, so a caller can show the text before a sentence as
 * context. `block` is the <p>, for highlighting; a batch caller drops it.
 * Sentences shorter than `minLength` are left out, as a claim that short is,
 * and so are lead-ins ending in a colon (UNCITED_LEAD_IN_RE).
 *
 * `splitSentences` defaults to core/claim.js's; the batch injects sentencex
 * (service/sentences.js), as it does for the lead.
 */
function uncitedSentences(root, {
    splitSentences: split = splitSentences,
    minLength = MIN_CLAIM_LENGTH,
    maxSentences = UNCITED_MAX_SENTENCES,
} = {}) {
    let blocks = bodyParagraphs(root);
    const usesLead = blocks.length === 0;
    if (usesLead) blocks = leadParagraphs(root).map(block => ({ block, sectionTitle: null }));

    const sentences = [];
    const paragraphs = [];
    let total = 0;
    const stats = { paragraphs: 0, sentences: 0, cited: 0, short: 0, leadIns: 0, uncited: 0 };
    for (const { block, sectionTitle } of blocks) {
        const { text, citedChars } = uncitedParagraphText(block);
        if (!text) continue;
        stats.paragraphs++;
        const found = [];
        let cursor = 0;
        for (const sentence of split(text)) {
            const at = text.indexOf(sentence, cursor);
            // A splitter that rewrites text (none does today) can't be
            // located; such a sentence counts as cited rather than guessed at.
            if (at < 0) continue;
            cursor = at + sentence.length;
            stats.sentences++;
            if (at < citedChars) { stats.cited++; continue; }
            if (sentence.length < minLength) { stats.short++; continue; }
            if (UNCITED_LEAD_IN_RE.test(sentence)) { stats.leadIns++; continue; }
            found.push({ text: sentence, start: at });
        }
        if (found.length === 0) continue;
        total += found.length;
        stats.uncited += found.length;
        const room = maxSentences - sentences.length;
        if (room <= 0) continue;
        const paragraphIndex = paragraphs.length;
        paragraphs.push({ index: paragraphIndex, sectionTitle, text, block });
        for (const s of found.slice(0, room)) {
            sentences.push({ index: sentences.length, paragraphIndex, sectionTitle, text: s.text, start: s.start });
        }
    }
    return {
        sentences,
        paragraphs,
        opening: usesLead ? '' : uncitedOpening(root),
        total,
        capped: total > sentences.length,
        usesLead,
        stats,
    };
}

// --- core/groups.js ---
// Adjacent-citation group semantics: when the collective (multi-source)
// verification for a group should fire, how a group's members collapse to
// one entry per distinct source, whether the collective verdict is worth
// running at all, and how a collective verdict merges with per-source
// results into one unit per claim.
//
// Extracted verbatim from main.js's verifyGroupCollective() and
// getReportUnits() so the userscript and the Toolforge batch pipeline
// (service/verifier.js) compute identical group units instead of maintaining
// two implementations that can silently drift — see docs/design-plans/
// 2026-08-22-batch-verification-and-persistence.md §2 and docs/design-plans/
// 2026-08-24-csv-deliverable-and-component-names.md (G4). Pure logic only:
// no DOM, no fetch, no provider call — callers own all of that.


/**
 * True when `citation` is the last member of its adjacent-citation group —
 * the point at which the group's collective verification should fire, once
 * per group rather than once per member. A solo citation (no group, or a
 * group of one) is never "close".
 */
function isGroupClose(citation) {
    return Boolean(citation && citation.groupSize > 1 && citation.groupIndex === citation.groupSize - 1);
}

/**
 * Dedupes an adjacent-citation group's members down to one entry per
 * distinct source. Two citations backed by the same named `<ref>` (or the
 * same URL at the same page number) collapse into a single entry carrying
 * both citation numbers, so the group prompt (assembleGroupSources()) isn't
 * asked to show the model the same source text twice.
 *
 * `sourceFor(member)` resolves one member to its source; callers own *how*,
 * because that differs by caller: the userscript looks a member up in its
 * `url|page=N`-keyed sourceCache, while the batch pipeline already carries
 * each citation's resolved `source` object directly
 * (service/claim-extractor.js's processArticle output). It must return
 * `{ key, url, content, error, status, citation?, judgedUnavailable? }` — `key`
 * is the dedup key; the rest become the entry's fields the first time that
 * key is seen. `judgedUnavailable` (see isJudgedUnavailable()) drops the
 * source's text from the entry if any member sharing the key sets it.
 * `citation` is the member's footnote text (core/citations.js's
 * referenceText), shown to the model under the source's URL.
 *
 * @param {Array<object>} members - Group members, sharing one groupId.
 * @param {(member: object) => {key: string, url?: string|null, content?: string|null, error?: string|null, status?: number|null, citation?: string|null, judgedUnavailable?: boolean}} sourceFor
 * @returns {Array<{citationNumbers: (string|number)[], url: string|null, citation: string|null, content: string|null, error: string|null, status: number|null}>}
 */
function groupSourceEntries(members, sourceFor) {
    const byKey = new Map();
    for (const member of members) {
        const { key, url, content, error, status, citation, judgedUnavailable } = sourceFor(member);
        let entry = byKey.get(key);
        if (!entry) {
            entry = {
                citationNumbers: [],
                url: url || null,
                citation: citation || null,
                content: content ?? null,
                error: error ?? null,
                status: status ?? null,
            };
            byKey.set(key, entry);
        }
        // Any member's own check finding no source behind the page is
        // enough: two members citing one source share its text.
        if (judgedUnavailable) markJudgedUnavailable(entry);
        entry.citationNumbers.push(member.citationNumber);
    }
    return Array.from(byKey.values());
}

/**
 * Shown to the model, in place of the source's text, for a source whose own
 * check came back SOURCE UNAVAILABLE.
 */
const JUDGED_UNAVAILABLE_REASON = 'checked on its own, the page did not contain the source\'s text';

/**
 * Whether a member's own (solo) result means its source counts as unread for
 * the group: the model, given the fetched page, said SOURCE UNAVAILABLE (an
 * error page, a login wall, a paywalled preview). The fetch succeeded, so the
 * text alone can't tell; the solo verdict can.
 *
 * Without this the group's combined check still read that page as a source
 * and could reach PARTIALLY SUPPORTED on the strength of a paywall preview
 * while every member card said Unavailable: two readings of the same page,
 * shown on one row. With it, the solo verdict, the stricter reading, wins
 * everywhere: shouldSkipCollective() and hasUnreadSource() count the source
 * as unread, and assembleGroupSources() labels it unavailable rather than
 * sending its text.
 *
 * An ERROR is not a judgement about the page (the model call failed), so it
 * leaves the source readable.
 *
 * @param {string|null|undefined} verdict - The member's solo verdict.
 */
function isJudgedUnavailable(verdict) {
    return String(verdict || '').toUpperCase() === 'SOURCE UNAVAILABLE';
}

function markJudgedUnavailable(entry) {
    entry.content = null;
    entry.status = null;
    entry.error = JUDGED_UNAVAILABLE_REASON;
}

/**
 * Whether the collective (multi-source) verdict should be skipped in favor
 * of the group's existing per-source results. True when at most one member
 * source has usable text (a source its own check judged unavailable has
 * none; see isJudgedUnavailable()) — with ≤1 available source, a collective verdict
 * would just restate the solo one, so running it would burn a model call to
 * say nothing new.
 *
 * @param {ReturnType<typeof groupSourceEntries>} entries
 */
function shouldSkipCollective(entries) {
    return entries.filter(isReadable).length <= 1;
}

/**
 * Whether any source cited for the group's claim could not be read. The
 * severity pass (core/severity.js's tierFor()) treats that like a truncated
 * source: a subclaim absent from the sources that were read may be in the one
 * that wasn't, so absence is discounted and contradiction is not.
 *
 * Holds for the combined verdict and for a member judged on its own source
 * alike. A flagged member's own source was necessarily read, so "any entry"
 * and "any other entry" are the same question.
 *
 * @param {ReturnType<typeof groupSourceEntries>} entries
 */
function hasUnreadSource(entries) {
    return entries.some(e => !isReadable(e));
}

function isReadable(entry) {
    return Boolean(entry.content && extractSourceText(entry.content).trim());
}

/**
 * Merges per-source results and collective group verdicts into one entry per
 * claim, in the order `results` presents them: a solo citation passes
 * through unchanged; an adjacent group collapses to its collective verdict.
 * A group whose collective check was skipped (§ shouldSkipCollective) falls
 * back to its per-source member results instead. A group whose collective
 * check hasn't completed yet (`groupResults` has no entry for it) is omitted
 * entirely — a result page that hasn't finished a group shouldn't report a
 * partial or wrong verdict for it.
 *
 * Drives the summary counts and the wikitext/plaintext exporters — this is
 * the merge that decides which row means "for a group, the collective
 * verdict is the one to publish" (docs/design-plans/
 * 2026-08-07-batch-source-checks-for-edit-suggestions.md §6).
 *
 * @param {Array<object>} results - Per-source results, one per citation.
 * @param {Map<string, object>} groupResults - Collective verdicts (or
 *   `{ skipped: true, groupId }` placeholders), keyed by groupId.
 */
function mergeReportUnits(results, groupResults) {
    const units = [];
    const seenGroups = new Set();
    for (const r of results) {
        if (r.groupSize && r.groupSize > 1) {
            if (seenGroups.has(r.groupId)) continue;
            seenGroups.add(r.groupId);
            const collective = groupResults.get(r.groupId);
            if (collective && !collective.skipped) {
                units.push(collective);
            } else if (collective && collective.skipped) {
                for (const x of results) {
                    if (x.groupId === r.groupId) units.push(x);
                }
            }
        } else {
            units.push(r);
        }
    }
    return units;
}

// --- core/providers.js ---
// LLM provider dispatch. Pure HTTP routing — callers build the prompt.

// Shared call shape for OpenAI-compatible chat-completion upstreams.
// Used by PublicAI/HF (proxy-routed; key injected upstream), HF when the
// caller supplies their own bearer token (direct call to the HF router),
// OpenRouter (which adds attribution headers and surfaces per-call cost),
// and the benchmark runner (which calls direct PublicAI/OpenAI endpoints
// with bearer auth from environment variables).
// `responseFormat` is OpenAI-compatible structured-output: pass
// `{ type: 'json_object' }` to force JSON-only output, or a JSON-schema
// object on backends that support it. OpenRouter passes the param
// through to the underlying model; backends that don't recognise it
// generally ignore it rather than error. Small / weaker instruction-tuned
// models benefit most — Granite 4.1 8B in particular regressed from
// ~0.5% to 13% JSON-parse failures under terser prompts until this
// hint was supplied, after which parse failures returned to 0.
// maxTokens default is deliberately generous (16384): reasoning models such as
// gpt-oss spend output tokens on hidden reasoning *before* writing the answer,
// and a hard claim over a long source can burn several thousand tokens
// reasoning. At the old 2048 default the budget ran out mid-reasoning, so the
// model returned finish_reason "length" with empty content (surfacing as the
// opaque "Invalid API response format"). Reasoning length is also stochastic —
// the same request measured anywhere from ~1.5k to ~4k reasoning tokens — so
// the ceiling needs comfortable headroom, not just enough for the average case.
// 16384 is ~4x the observed worst case. Only tokens actually generated are
// billed, non-reasoning models stop well before the ceiling, and OpenAI-
// compatible endpoints clamp an over-large max_tokens to the model's own limit
// rather than erroring — so this larger default is safe for every shared caller.
async function callOpenAICompatibleChat({ url, apiKey, model, systemPrompt, userContent, label, extraHeaders, extraBody, maxTokens = 16384, temperature = 0.1, responseFormat }) {
    const requestBody = {
        model: model,
        messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userContent }
        ],
        max_tokens: maxTokens,
        temperature: temperature
    };
    if (extraBody) Object.assign(requestBody, extraBody);
    if (responseFormat) requestBody.response_format = responseFormat;

    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
    if (extraHeaders) Object.assign(headers, extraHeaders);

    const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorText = await response.text();
        let errorMessage;
        try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.error?.message || errorText;
        } catch {
            errorMessage = errorText;
        }
        // 413 is a byte cap on the request body (the CORS proxy rejects the
        // request before the model sees it), not a model context limit — so the
        // fix is a shorter source or a provider that calls its API directly
        // rather than through the size-limited proxy.
        if (response.status === 413) {
            throw new Error(`${label}: the source is too large to send. Trim the source text, or switch to a provider that calls its API directly (Claude, Gemini, or OpenAI).`);
        }
        throw new Error(`${label} API request failed (${response.status}): ${errorMessage}`);
    }

    const data = await response.json();

    const choice = data.choices?.[0];
    if (!choice?.message?.content) {
        // Reasoning models (e.g. gpt-oss) emit hidden reasoning before the
        // answer; if the output budget runs out mid-reasoning the response
        // comes back with finish_reason "length" and empty content. Name that
        // failure specifically so the user knows to raise the budget / simplify
        // the claim rather than assume the source or provider is broken.
        if (choice?.finish_reason === 'length') {
            throw new Error(`${label}: the model ran out of output budget (${maxTokens} tokens) before answering — it spent the whole budget reasoning. Try a shorter source, a simpler claim, or a non-reasoning provider.`);
        }
        throw new Error(`Invalid API response format (${label}: no content${choice?.finish_reason ? `, finish_reason "${choice.finish_reason}"` : ''})`);
    }

    return {
        text: data.choices[0].message.content,
        usage: {
            input: data.usage?.prompt_tokens || 0,
            output: data.usage?.completion_tokens || 0,
            cost_usd: data.usage?.cost ?? null
        }
    };
}

async function callPublicAIAPI({ apiKey, model, systemPrompt, userContent, workerBase = 'https://publicai-proxy.alaexis.workers.dev', maxTokens, temperature }) {
    return callOpenAICompatibleChat({
        url: workerBase,
        apiKey,
        model, systemPrompt, userContent, maxTokens, temperature,
        label: 'PublicAI',
    });
}

// tf-llm-router (https://github.com/alex-o-748/tf-llm-router), the Toolforge
// tool that reaches Lift Wing and HuggingFace with the tool's own credentials.
const LLM_ROUTER_BASE = 'https://llm-router.toolforge.org';

// Server-side callers (the batch sweeps, the public API, benchmark runs) hold
// a shared secret from the router's ROUTER_API_KEYS, which exempts them from
// the limit the router puts on anonymous callers. It goes out as a Bearer
// token, and only to the router's own origin: a workerBase pointing anywhere
// else (the Cloudflare worker, a local fixture) never receives it. The router
// ignores the header until it has keys configured, so sending it early is
// safe. The userscript has no key and never passes one.
function routerAuthHeaders(url, routerKey) {
    if (!routerKey) return {};
    let origin;
    try { origin = new URL(url).origin; } catch { return {}; }
    return origin === LLM_ROUTER_BASE ? { 'Authorization': `Bearer ${routerKey}` } : {};
}

// HF direct router endpoint, used when the caller supplies an apiKey.
// Without one, the call falls back to the worker proxy's /hf path, which
// injects an upstream key on the user's behalf.
const HF_DIRECT_URL = 'https://router.huggingface.co/v1/chat/completions';

async function callHuggingFaceAPI({ apiKey, model, systemPrompt, userContent, workerBase = 'https://publicai-proxy.alaexis.workers.dev', maxTokens, temperature, extraHeaders, routerKey }) {
    const direct = Boolean(apiKey);
    const url = direct ? HF_DIRECT_URL : `${workerBase}/hf`;
    return callOpenAICompatibleChat({
        url,
        apiKey: direct ? apiKey : undefined,
        model, systemPrompt, userContent, maxTokens, temperature,
        label: 'HuggingFace',
        extraHeaders: { ...extraHeaders, ...routerAuthHeaders(url, routerKey) },
    });
}

// Wikimedia Lift Wing hosts Qwen on WMF infrastructure. Always route these
// requests through the tf-llm-router Toolforge app: unlike the generic
// Cloudflare worker, that app reaches Lift Wing from Wikimedia infrastructure
// and owns the provider-specific response cleanup and credentials. Toolforge is
// the default for every consumer; workerBase remains an explicit override for
// local contract tests and emergency routing during an outage. The router
// clamps max_tokens to 4096, so use that as the default.
async function callLiftwingAPI({ model, systemPrompt, userContent, workerBase = LLM_ROUTER_BASE, maxTokens = 4096, temperature, routerKey }) {
    const url = `${workerBase}/liftwing`;
    return callOpenAICompatibleChat({
        url,
        model, systemPrompt, userContent, maxTokens, temperature,
        label: 'Lift Wing',
        extraHeaders: routerAuthHeaders(url, routerKey),
    });
}

// OpenRouter routes OpenAI-compatible requests across many open-weight backends.
// Per-call USD cost is surfaced on response.usage.cost (no opt-in flag required
// as of 2026; the older `usage: { include: true }` parameter is deprecated).
// Attribution headers (HTTP-Referer + X-Title) are recommended by OpenRouter
// for analytics; they don't affect routing.
async function callOpenRouterAPI({ apiKey, model, systemPrompt, userContent, maxTokens, temperature, extraBody, responseFormat }) {
    return callOpenAICompatibleChat({
        url: 'https://openrouter.ai/api/v1/chat/completions',
        apiKey,
        model, systemPrompt, userContent, maxTokens, temperature, extraBody, responseFormat,
        label: 'OpenRouter',
        extraHeaders: {
            'HTTP-Referer': 'https://github.com/alex-o-748/citation-checker-script',
            'X-Title': 'citation-checker-script',
        },
    });
}

// `effort` sets output_config.effort ("low"|"medium"|"high"|"xhigh"|"max") — GA,
// no beta header needed. Only pass it for models that support the effort ladder
// (Sonnet 5, Opus 5/4.8/4.7, Fable 5, Opus 4.6/Sonnet 4.6); Sonnet 4.5 and Haiku
// 4.5 don't recognize it and return 400, so it must stay opt-in per caller rather
// than a blanket default here.
async function callClaudeAPI({ apiKey, model, systemPrompt, userContent, maxTokens = 3000, effort }) {
    const requestBody = {
        model: model,
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: [{ role: "user", content: userContent }]
    };
    if (effort) requestBody.output_config = { effort };

    const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API request failed (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    // content[0] is not necessarily the answer: a model with adaptive thinking
    // on (Sonnet 5, Opus 5/4.7/4.8, Fable 5 — enabled by default when `thinking`
    // is omitted, unlike Sonnet 4.6/Opus 4.6 which require it explicitly) returns
    // a `thinking` block first, which has no `.text`. Find the actual text block
    // instead of indexing blindly.
    const textBlock = data.content?.find(block => block.type === 'text');
    if (!textBlock) {
        throw new Error(`Invalid API response format (Claude: no text block${data.stop_reason ? `, stop_reason "${data.stop_reason}"` : ''})`);
    }
    return {
        text: textBlock.text,
        usage: {
            input: data.usage?.input_tokens || 0,
            output: data.usage?.output_tokens || 0,
            cost_usd: null
        }
    };
}

async function callGeminiAPI({ apiKey, model, systemPrompt, userContent, maxTokens = 2048, temperature = 0.1, useStructuredPrompt = true }) {
    const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    // useStructuredPrompt:true (default) uses Gemini's proper systemInstruction
    // + contents shape; the userscript and CLI have always used this.
    // useStructuredPrompt:false concatenates `${systemPrompt}\n\n${userContent}`
    // into a single user turn — the historical benchmark-runner shape, kept
    // available so past benchmark numbers stay reproducible until a deliberate
    // re-baselining run picks the canonical shape.
    const requestBody = useStructuredPrompt
        ? {
            contents: [{ parts: [{ text: userContent }] }],
            systemInstruction: { parts: [{ text: systemPrompt }] },
        }
        : {
            contents: [{ parts: [{ text: `${systemPrompt}\n\n${userContent}` }] }],
        };
    requestBody.generationConfig = {
        maxOutputTokens: maxTokens,
        temperature: temperature,
        // responseMimeType: 'application/json' constrains Gemini to emit
        // syntactically valid JSON only. Without it, Gemini occasionally
        // wraps output in markdown fences or emits prose, both of which
        // the verdict parser fails on. See issue #75.
        responseMimeType: 'application/json'
    };

    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) headers['x-goog-api-key'] = apiKey;
    const response = await fetch(API_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody)
    });

    const responseData = await response.json();

    if (!response.ok) {
        const errorDetail = responseData.error?.message || response.statusText;
        throw new Error(`API request failed (${response.status}): ${errorDetail}`);
    }

    if (!responseData.candidates?.[0]?.content?.parts?.[0]?.text) {
        throw new Error('Invalid API response format or no content generated.');
    }

    return {
        text: responseData.candidates[0].content.parts[0].text,
        usage: {
            input: responseData.usageMetadata?.promptTokenCount || 0,
            output: responseData.usageMetadata?.candidatesTokenCount || 0,
            cost_usd: null
        }
    };
}

async function callOpenAIAPI({ apiKey, model, systemPrompt, userContent, maxTokens = 2000, temperature = 0.1 }) {
    const requestBody = {
        model: model,
        max_tokens: maxTokens,
        messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userContent }
        ],
        temperature: temperature
    };

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const errorText = await response.text();
        let errorMessage;
        try {
            const errorData = JSON.parse(errorText);
            errorMessage = errorData.error?.message || errorText;
        } catch {
            errorMessage = errorText;
        }
        throw new Error(`API request failed (${response.status}): ${errorMessage}`);
    }

    const data = await response.json();

    if (!data.choices?.[0]?.message?.content) {
        throw new Error('Invalid API response format');
    }

    return {
        text: data.choices[0].message.content,
        usage: {
            input: data.usage?.prompt_tokens || 0,
            output: data.usage?.completion_tokens || 0,
            cost_usd: null
        }
    };
}

// Output budget for a collective (multi-source) group check, per provider.
// A group call carries several sources and asks for a rationale that names
// each one, so it needs more room than a single-source check — above all on
// models that think before answering (gemini-flash-latest spends its thinking
// out of maxOutputTokens). Providers absent here keep their function default:
// the OpenAI-compatible ones already default to 16384, and the Lift Wing
// router clamps anything over 4096.
const GROUP_MAX_TOKENS = Object.freeze({
    claude: 6000,
    gemini: 8192,
    openai: 4000,
});

function groupMaxTokens(name) {
    return GROUP_MAX_TOKENS[name];
}

async function callProviderAPI(name, config) {
    switch (name) {
        case 'publicai':    return await callPublicAIAPI(config);
        case 'huggingface': return await callHuggingFaceAPI(config);
        case 'liftwing':    return await callLiftwingAPI(config);
        case 'liftwing-safeguard': return await callLiftwingAPI(config);
        case 'openrouter':  return await callOpenRouterAPI(config);
        case 'claude':      return await callClaudeAPI(config);
        case 'gemini':      return await callGeminiAPI(config);
        case 'openai':      return await callOpenAIAPI(config);
        default: throw new Error(`Unknown provider: ${name}`);
    }
}

// --- core/worker.js ---
// Calls to the Cloudflare Worker proxy: source fetching and verification logging.


// Identifies this codebase's direct calls to archive.org (the Wayback
// availability lookup below) — without it, that request carries no
// distinguishing UA at all. fetchViaProxy's calls go through workerBase (our
// own proxy/sidecar infra), which brands its own outbound requests
// separately (see tf-source-fetcher's src/config.js), so this only needs to
// cover the one call this module makes to a third party directly.
//
// Duplicated from core/wikipedia.js's DEFAULT_USER_AGENT rather than
// imported: this module is inlined into main.js by scripts/sync-main.js,
// which strips `import` lines outright rather than resolving them — an
// import here would silently vanish from the userscript build and throw a
// ReferenceError in the browser.
const DEFAULT_USER_AGENT =
    'citation-checker-script (https://github.com/alex-o-748/citation-checker-script)';

// Without a bound here, a single stalled connection hangs forever.
//
// core/wikipedia.js already carries this exact fix for *article* fetches,
// added after a batch of 30 sequential fetches took roughly an hour on
// Toolforge's shared egress. Source fetching had no equivalent, and it is the
// worse place to lack one: service/run-sweep.js fetches sources serially, so
// one hung connection stops the whole sweep rather than slowing it — observed
// in practice on a 100-article run, frozen at article 13 for sixteen hours
// with the job still nominally alive and the CSV not growing.
//
// Larger than core/wikipedia.js's 20s because this request is two hops: the
// client waits on tf-source-fetcher, which is itself waiting on a
// third-party publisher under its own FETCH_TIMEOUT_MS. Cutting the client
// off first would abandon work the fetcher was about to return. Measured
// per-citation fetch cost is ~2.6s, so this is roughly 20x the average and
// only ever fires on a genuine hang.
const DEFAULT_SOURCE_FETCH_TIMEOUT_MS = 60000;

// The Wayback availability lookup is one small JSON call straight to
// archive.org, not a two-hop page fetch, so it gets its own, shorter bound.
// It used to share the 60s above, which meant a slow availability API could
// hold a citation — and, in a serial batch, the whole sweep — for a minute
// per failed source before even trying the snapshot. Not measured: if
// timeouts here start costing real snapshots, onRequest's
// `wayback-availability` records carry the latency to size it from.
const DEFAULT_WAYBACK_LOOKUP_TIMEOUT_MS = 10000;

// AbortController is available in every target: browsers (the userscript) and
// Node 16+ (CLI, benchmark, batch pipeline).
function withTimeout(timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return { signal: controller.signal, done: () => clearTimeout(timer) };
}

function timeoutMessage(error, timeoutMs, what) {
    return error?.name === 'AbortError'
        ? `${what} timed out after ${timeoutMs}ms`
        : (error?.message || String(error));
}

// Whether a fetcher response's content stops short of the real document.
//
// The fetcher's own `truncated` flag decides whenever the response carries one.
// tf-source-fetcher always sends it, and it is the only signal that covers
// every way that service cuts — including a page clamped *before* extraction,
// whose text can be far below any length threshold.
//
// The Cloudflare Worker sends no flag. Its one cut is `.substring(0, 100000)`,
// so a response landing exactly on that length is the only evidence there is.
//
// This replaces `truncated === true || length >= 12000`. The 12,000 was the
// Worker's old cap; once it rose to 100,000 the rule marked long-but-whole
// sources as truncated (35 of 143 Worker fetches of the benchmark sources on
// 2026-10-02), and the batch pipeline discounts or drops findings on a
// truncated source. benchmark/extract_dataset.js imports this rather than
// keeping its own copy, so the two cannot drift again.
const WORKER_CONTENT_CAP = 100000;

function isContentTruncated(data) {
    if (typeof data?.truncated === 'boolean') return data.truncated;
    return (data?.content?.length ?? 0) >= WORKER_CONTENT_CAP;
}

// --- Undecodable sources ---
//
// Both fetchers used to decode every page as UTF-8, so a Windows-1251 or
// KOI8-R page — older Russian sites, and Wayback snapshots of them — arrived
// as a wall of U+FFFD with a 200. The model was then shown noise: sometimes it
// said so (SOURCE UNAVAILABLE), sometimes it reported a passage that is in the
// source verbatim as "not mentioned" (ru:Еврейские беженцы [62], 2026-11-05).
// The fetchers now decode by charset (public-ai-proxy and tf-source-fetcher,
// src/charset.js in each); this is the backstop for any decode failure that
// still gets through. Such a fetch is treated as a failed one — never as
// content — so the archive -> live and live -> Wayback fallbacks get their
// chance, and a check with nothing readable ends as SOURCE UNAVAILABLE (with
// the paste / PDF prompt in the userscript) instead of a verdict on noise.
const UNDECODABLE_SOURCE_ERROR = 'Source text could not be decoded (wrong character encoding)';

// A failed decode is overwhelmingly damage (72% and 82% on the two reported
// sources); a clean page has none, or a stray handful from one bad byte. The
// thresholds sit far from both.
const GARBLED_MIN_SHARE = 0.05;
const GARBLED_MIN_COUNT = 50;

// The same bug's mirror image: UTF-8 read as Latin-1 turns every Cyrillic
// letter into a pair starting Ð or Ñ ("Ð•Ð²Ñ€ÐµÐ¸"), which a U+FFFD count misses.
const MOJIBAKE_PAIR = /[ÐÑ][\u0080-\u00BF]/g;

/**
 * Scores text for decode damage.
 * @returns {{ length, replacement, mojibake, share, garbled: boolean }}
 */
function encodingDamage(text) {
    const s = typeof text === 'string' ? text : '';
    let replacement = 0;
    for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) === 0xFFFD) replacement++;
    const mojibake = (s.match(MOJIBAKE_PAIR) || []).length * 2;
    const damaged = Math.max(replacement, mojibake);
    const share = s.length ? damaged / s.length : 0;
    return {
        length: s.length,
        replacement,
        mojibake,
        share,
        garbled: damaged >= GARBLED_MIN_COUNT && share >= GARBLED_MIN_SHARE,
    };
}

// --- Too little visible text to be a source ---
//
// A fetch counts as content only above MIN_SOURCE_CONTENT_CHARS, but measured
// in *visible* characters: whitespace and invisible format characters (\p{Cf}:
// zero-width space/joiners, soft hyphen, bidi marks, BOM; plus U+034F) are
// not counted. Some pages pad their markup with runs of them (the email
// "preheader" trick). Counting them raw let an S&P Global Ratings page that the
// fetcher reduced to its <title> (about 90 visible characters, then 77
// U+200C each followed by a space: 263 in all) pass as content (2026-11-08,
// en:2026 Paraguay banking crisis [8]). The model was then given a headline,
// treated it as a usable source, and reported the claim as an omission when
// the right answer was SOURCE UNAVAILABLE. The content itself is passed on
// unchanged; this only decides whether there is any.
const MIN_SOURCE_CONTENT_CHARS = 100;
const INVISIBLE_CHARS = /[\s\p{Cf}͏]/gu;

function visibleLength(text) {
    return typeof text === 'string' ? text.replace(INVISIBLE_CHARS, '').length : 0;
}

// `onRequest`, when supplied, is called once per outbound HTTP call this
// function makes — `{ kind: 'source-fetch', url, status, ok, error, latencyMs,
// bytes }` — regardless of success or failure. It exists for the Internet
// Archive load-test runner (service/ia-load-test.js), which needs per-request
// telemetry that the returned `{content, error, status}` summary can't carry;
// no caller in this repo passed it before that runner, so omitting it is a
// silent no-op and default behavior is unchanged.
async function fetchViaProxy(fetchUrl, pageNum, workerBase, sourceUrl, onRequest, timeoutMs) {
    const startedAt = Date.now();
    const report = (status, ok, error, bytes = null) => {
        onRequest?.({ kind: 'source-fetch', url: fetchUrl, status, ok, error, latencyMs: Date.now() - startedAt, bytes });
    };
    try {
        let proxyUrl = `${workerBase}/?fetch=${encodeURIComponent(fetchUrl)}`;
        if (pageNum) {
            proxyUrl += `&page=${pageNum}`;
        }
        const { signal, done } = withTimeout(timeoutMs);
        let response;
        try {
            response = await fetch(proxyUrl, { signal });
        } finally {
            done();
        }
        const proxyStatus = response.status;
        let data = null;
        try {
            data = await response.json();
        } catch (_) {
            report(proxyStatus, false, `non-JSON response (HTTP ${proxyStatus})`);
            // proxyFailure: the proxy did not answer in its own protocol at
            // all — a front-proxy error page rather than a verdict about the
            // source. See isRetryableProxyResult().
            return { content: null, error: `Proxy returned non-JSON response (HTTP ${proxyStatus})`, status: proxyStatus, proxyFailure: true };
        }

        const status = (data && typeof data.status === 'number') ? data.status : proxyStatus;

        if (data.error) {
            console.warn('[CitationVerifier] Proxy error:', data.error);
            report(status, false, data.error);
            // errorCode: why tf-source-fetcher could not reach the publisher
            // (ENOTFOUND, ECONNREFUSED, ...). Only that fetcher sends it, and
            // only for a connection-level failure; see isPublisherNetworkFailure.
            return data.errorCode
                ? { content: null, error: data.error, status, errorCode: data.errorCode }
                : { content: null, error: data.error, status };
        }

        if (visibleLength(data.content) > MIN_SOURCE_CONTENT_CHARS) {
            // Not retryable (a 200): the same bytes would decode the same way.
            // Returned as a failure so fetchSourceContent's fallbacks run.
            if (encodingDamage(data.content).garbled) {
                console.warn('[CitationVerifier] Source text is undecodable (character encoding):', fetchUrl);
                report(status, false, UNDECODABLE_SOURCE_ERROR);
                return { content: null, error: UNDECODABLE_SOURCE_ERROR, status };
            }
            const isTruncated = isContentTruncated(data);
            let meta = `Source URL: ${sourceUrl}`;
            if (data.pdf) {
                meta += `\nPDF: ${data.totalPages} pages`;
                if (data.page) {
                    meta += ` (extracted page ${data.page})`;
                }
            }
            if (isTruncated) {
                meta += `\nTruncated: true`;
            }
            report(status, true, null, data.content.length);
            return { content: `${meta}\n\nSource Content:\n${data.content}`, error: null, status };
        }

        if (data.pdf && !pageNum && data.totalPages > 15) {
            console.log('[CitationVerifier] Large PDF without page param, content may be truncated');
        }
        report(status, false, 'empty or too-short content');
        return { content: null, error: 'Source content was empty or too short to verify', status };
    } catch (error) {
        const message = timeoutMessage(error, timeoutMs, 'Source fetch');
        report(null, false, message);
        console.error('Proxy fetch failed:', message);
        return { content: null, error: message, status: null, proxyFailure: true };
    }
}

// --- Retrying a failed proxy fetch ---
//
// fetchViaProxy() returns rather than throws, so a transient failure used to
// become a permanent `SOURCE UNAVAILABLE` row with nothing in between. That is
// not theoretical: on 2026-09-17 `source-fetcher` was found crash-looping (27
// restarts in two days, JS heap OOM), and every request that landed inside a
// restart window came back 502 from the front proxy. Across two 100-article
// batches that silently destroyed 689 sources; a third run lost 27% of its
// fetches the same way. Each of those windows lasts seconds. A single retry
// would have ridden out most of them.
//
// WHAT IS RETRIED, AND WHAT DELIBERATELY IS NOT. Only failures of the *proxy
// itself* — a 429/5xx from the gateway, or no response at all (timeout or
// transport error reaching it). A failure the proxy reports *about the source*
// is a property of that URL and will reproduce identically: 403, 404, 405,
// robots.txt exclusions, "empty or too short", a bad PDF page number. Retrying
// those buys nothing and adds load to a service that is already the
// bottleneck.
const RETRYABLE_PROXY_STATUS = new Set([429, 500, 502, 503, 504]);

// Messages the fetcher uses when IT could not complete a request at all, as
// opposed to reporting what a source said back. This is the load-bearing
// distinction, and the first version of this module got it wrong.
//
// That version keyed on whether the proxy had answered in its own protocol at
// all, reasoning that a JSON body always describes a source. It does not: when
// `source-fetcher` cannot reach a publisher it reports its own transport
// failure *as JSON*, carrying a 5xx status — `{"error": "fetch failed",
// "status": 502}`. Measured on a 100-article run, 2026-09-18: of 2,742 failing
// rows, **2,201 were exactly that shape** and the gate declined to retry every
// one. Only 526 were the non-JSON front-proxy error the gate did catch.
//
// What separates the two is the wording, which is stable: the fetcher says
// "Source returned HTTP 403" when the publisher answered, and "fetch failed"
// or "terminated" when it never got that far.
//
// `Request to source timed out` is deliberately absent. That one *is* about
// the publisher — it is slow, not unreachable — and four attempts against the
// 60s source-fetch timeout is punitive for something that will time out again.
const PROXY_TRANSPORT_FAILURE = /^(?:fetch failed|terminated)$|^Source fetch timed out/i;

// ...except that "fetch failed" in the fetcher's JSON is never the fetcher's
// own failure: when it is down, the front proxy answers with an HTML error
// page, which is the non-JSON `proxyFailure` case below. JSON saying "fetch
// failed" means the fetcher was up and the *publisher* was unreachable — and
// Node reports a domain that no longer exists with the same two words as a
// connection that merely blipped. Link rot is the common case of the former,
// and each one was retried four times (~7s of backoff) for a failure that
// reproduces every time. About a fifth of one large sweep's unavailable
// sources ended as "fetch failed" (reported 2026-10-03), each having paid for
// all four attempts.
//
// tf-source-fetcher now passes Node's code through as `errorCode`, which
// separates the two. These codes are about the publisher and reproduce on an
// immediate retry: no DNS record, no answer to the connect at all (consistent
// with "Request to source timed out" above), and a TLS setup that cannot
// validate. Left retryable: resets mid-response (ECONNRESET, UND_ERR_SOCKET),
// temporary DNS failure (EAI_AGAIN), unreachable networks, and refused
// connections (ECONNREFUSED). The last was in the skip list at first, and
// measurement took it out: two sweeps of the same 10 articles, an hour apart
// (2026-10-05), saw 54 refusals and then 14 — a site that refuses for a while
// (a firewall reacting to a burst, a server mid-restart) is common, so a
// refusal is not evidence the source is gone.
// With no errorCode (an older fetcher, or the Cloudflare Worker), the message
// rule above applies unchanged.
//
// The fetcher caches a narrower set of these (src/networkError.js); the two
// lists need not agree — a retry of a cached failure is just a cache hit.
const PUBLISHER_NETWORK_FAILURE_CODES = new Set([
    'ENOTFOUND',
    'UND_ERR_CONNECT_TIMEOUT',
    'ETIMEDOUT',
    'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
    'EPROTO',
]);
const TLS_FAILURE_CODE = /CERT|^ERR_TLS_|^ERR_SSL_/;

function isPublisherNetworkFailure(errorCode) {
    if (typeof errorCode !== 'string' || !errorCode) return false;
    return PUBLISHER_NETWORK_FAILURE_CODES.has(errorCode) || TLS_FAILURE_CODE.test(errorCode);
}

function isRetryableProxyResult(result) {
    if (!result || result.content) return false;

    // The fetcher told us exactly why the publisher was unreachable, and it
    // will be unreachable again. Goes straight to the Wayback fallback.
    if (isPublisherNetworkFailure(result.errorCode)) return false;

    // The fetcher's own transport failure, however it was reported — in JSON
    // with a 5xx status, or from fetchViaProxy's catch with no status at all.
    if (PROXY_TRANSPORT_FAILURE.test((result.error ?? '').trim())) return true;

    // Otherwise the proxy answered about the source, and `status` carries the
    // *upstream* code — so a 503 from the publisher and a 503 from our gateway
    // look identical by status and are opposites in meaning. Only the gateway's
    // own failure (a front-proxy error page, never valid JSON) is ours to
    // retry; the publisher's is a property of that URL and reproduces.
    if (!result.proxyFailure) return false;
    return typeof result.status === 'number' && RETRYABLE_PROXY_STATUS.has(result.status);
}

// What a batch run's stage-3 stub returns for every citation (service/
// run-sweep.js, service/run-extract.js). Named here so the post-run checks can
// recognise a run that never fetched anything.
const STUB_FETCH_ERROR = 'source fetching not wired up — pass --live-source-fetch to fetch via tf-source-fetcher';

// Sorts a fetch error message — the fetch_error column of a batch CSV — by
// whose failure it was. Lives beside the code that writes these messages so
// that rewording one breaks a test (tests/worker.test.js) instead of silently
// moving post-run counts between buckets (service/sweep-checks.js).
//
// Ours: the fetcher never answered in its own protocol (the front-proxy error
// page a crash-looping pod produces), or never answered in time. Everything
// else is the fetcher reporting what a publisher did — see the comments above
// PROXY_TRANSPORT_FAILURE for why JSON "fetch failed" is the publisher's.
const FETCH_ERROR_KINDS = Object.freeze({
    STUB: 'stub',
    FETCHER_DOWN: 'fetcher_down',
    FETCHER_TIMEOUT: 'fetcher_timeout',
    PUBLISHER_HTTP: 'publisher_http',
    PUBLISHER_NETWORK: 'publisher_network',
    PUBLISHER_TIMEOUT: 'publisher_timeout',
    EMPTY_CONTENT: 'empty_content',
    UNDECODABLE: 'undecodable',
    OTHER: 'other',
});
const OUR_FETCH_ERROR_KINDS = new Set([FETCH_ERROR_KINDS.FETCHER_DOWN, FETCH_ERROR_KINDS.FETCHER_TIMEOUT]);

function classifyFetchError(message) {
    const text = (message ?? '').trim();
    if (!text) return null;
    if (text === STUB_FETCH_ERROR) return FETCH_ERROR_KINDS.STUB;
    if (/^Proxy returned non-JSON response/.test(text)) return FETCH_ERROR_KINDS.FETCHER_DOWN;
    if (/^Source fetch timed out/.test(text)) return FETCH_ERROR_KINDS.FETCHER_TIMEOUT;
    if (/^Source returned HTTP \d+/.test(text)) return FETCH_ERROR_KINDS.PUBLISHER_HTTP;
    if (/^Request to source timed out/i.test(text)) return FETCH_ERROR_KINDS.PUBLISHER_TIMEOUT;
    if (/^(?:fetch failed|terminated)\b/i.test(text)) return FETCH_ERROR_KINDS.PUBLISHER_NETWORK;
    if (/^Source content was empty or too short/.test(text)) return FETCH_ERROR_KINDS.EMPTY_CONTENT;
    if (text === UNDECODABLE_SOURCE_ERROR) return FETCH_ERROR_KINDS.UNDECODABLE;
    return FETCH_ERROR_KINDS.OTHER;
}

function isOurFetchFailure(kind) {
    return OUR_FETCH_ERROR_KINDS.has(kind);
}

// Fewer attempts and a tighter backoff than the model-call path: a sweep makes
// one of these per citation and mature articles carry hundreds, so the 5-try /
// 30s-cap defaults in core/retry.js would add hours. 1s + 2s + 4s spans a pod
// restart while costing at most ~7s on a source that is genuinely gone.
const DEFAULT_SOURCE_FETCH_RETRY = Object.freeze({
    maxRetries: 4,
    minBackoffMs: 1000,
    maxBackoffMs: 8000,
    jitterMs: 250,
});

// Runs `fn` under the caller's per-host gate, if there is one. See
// fetchSourceContent's `hostGate`.
function throughHostGate(hostGate, requestUrl, fn) {
    if (!hostGate) return fn();
    let host;
    try {
        host = new URL(requestUrl).host;
    } catch (_) {
        host = requestUrl;
    }
    return hostGate(host, fn);
}

// Translates fetchViaProxy's returned failure into the thrown form withRetry
// expects, then translates it back. The thrown messages are shaped to match
// core/retry.js's isRetryableError() — "HTTP <status>" and the exact string
// "fetch failed" — so the retry decision stays in one place rather than being
// re-implemented here.
async function fetchViaProxyWithRetry(fetchUrl, pageNum, workerBase, sourceUrl, onRequest, timeoutMs, retry, hostGate) {
    let lastResult = null;
    try {
        return await withRetry(async () => {
            // Gated per attempt, not around the whole retry loop, so the host's
            // slot is free for someone else during the backoff sleep.
            const result = await throughHostGate(hostGate, fetchUrl,
                () => fetchViaProxy(fetchUrl, pageNum, workerBase, sourceUrl, onRequest, timeoutMs));
            lastResult = result;
            if (isRetryableProxyResult(result)) {
                throw new Error(typeof result.status === 'number' ? `HTTP ${result.status}` : 'fetch failed');
            }
            return result;
        }, { ...DEFAULT_SOURCE_FETCH_RETRY, ...(retry ?? {}) });
    } catch (_) {
        // Every attempt failed. Return the last real result so the caller still
        // gets the proxy's own status and message — the CSV's fetch_status
        // column is what makes an outage diagnosable after the fact.
        return lastResult ?? { content: null, error: 'Source fetch failed', status: null };
    }
}

async function findWaybackSnapshot(url, onRequest, timeoutMs, hostGate) {
    const apiUrl = `https://archive.org/wayback/available?url=${encodeURIComponent(url)}`;
    return throughHostGate(hostGate, apiUrl, () => lookUpWaybackSnapshot(apiUrl, url, onRequest, timeoutMs));
}

async function lookUpWaybackSnapshot(apiUrl, url, onRequest, timeoutMs) {
    const startedAt = Date.now();
    try {
        const { signal, done } = withTimeout(timeoutMs);
        let response;
        let data;
        try {
            response = await fetch(apiUrl, { headers: { 'User-Agent': DEFAULT_USER_AGENT }, signal });
            data = await response.json();
        } finally {
            done();
        }
        onRequest?.({ kind: 'wayback-availability', url, status: response.status, ok: response.ok, error: null, latencyMs: Date.now() - startedAt, bytes: null });
        const snapshot = data?.archived_snapshots?.closest;
        if (snapshot?.available && snapshot.timestamp) {
            return `https://web.archive.org/web/${snapshot.timestamp}id_/${url}`;
        }
    } catch (e) {
        const message = timeoutMessage(e, timeoutMs, 'Wayback availability check');
        onRequest?.({ kind: 'wayback-availability', url, status: null, ok: false, error: message, latencyMs: Date.now() - startedAt, bytes: null });
        console.warn('[CitationVerifier] Wayback availability check failed:', message);
    }
    return null;
}

// Always returns { content, error, status }. `content` is the formatted source
// text on success and null on any failure; `error` is a short human-readable
// reason when content is null; `status` is the upstream HTTP status code if the
// proxy reports one (`data.status`), otherwise the proxy's own response status,
// or null if we never got a response at all. A failure tf-source-fetcher
// could attribute to a connection error also carries `errorCode` (ENOTFOUND,
// ECONNREFUSED, ...) — see isPublisherNetworkFailure.
//
// `archiveFirst` skips the live-publisher fetch entirely and goes straight to
// the Wayback snapshot lookup — for the Internet Archive load-test runner,
// which must never send traffic to a third-party publisher (see
// service/ia-load-test.js). Default behavior (live-first, Wayback as a
// fallback) is unchanged for the userscript, CLI, and batch pipeline.
//
// `waybackTimeoutMs` bounds the archive.org availability lookup separately
// from `timeoutMs` — see DEFAULT_WAYBACK_LOOKUP_TIMEOUT_MS.
//
// `hostGate(host, fn)`, when supplied, wraps every outbound request this makes
// — the live fetch, each retry, the availability lookup, the snapshot fetch —
// keyed on the host that request is actually *for*. It exists for the batch
// pipeline's concurrent fetching (service/host-pool.js), which must never have
// two requests in flight to one host. Keying on the citation's URL alone is
// not enough: every dead link's fallback converges on archive.org and
// web.archive.org. The userscript and CLI fetch one source at a time and pass
// nothing.
async function fetchSourceContent(url, pageNum, { workerBase = 'https://publicai-proxy.alaexis.workers.dev', archiveFirst = false, onRequest, timeoutMs = DEFAULT_SOURCE_FETCH_TIMEOUT_MS, waybackTimeoutMs = DEFAULT_WAYBACK_LOOKUP_TIMEOUT_MS, retry, hostGate } = {}) {
    if (isGoogleBooksUrl(url)) {
        console.log('[CitationVerifier] Skipping Google Books URL:', url);
        return { content: null, error: 'Google Books URL skipped (no fetchable content)', status: null };
    }

    const archiveInfo = parseArchiveOrgUrl(url);
    if (archiveInfo) {
        const rawUrl = `https://web.archive.org/web/${archiveInfo.timestamp}id_/${archiveInfo.originalUrl}`;
        console.log('[CitationVerifier] Fetching via Wayback raw endpoint');
        const archived = await fetchViaProxyWithRetry(rawUrl, pageNum, workerBase, url, onRequest, timeoutMs, retry, hostGate);
        // A citation's "Archived" link is preferred (extractHttpUrl), but the
        // snapshot can fail while the live page is fine — archive.org
        // rate-limits the proxy with a 429, which the user saw as a perfectly
        // reachable openDemocracy source demanding a paste (2026-10-08). The
        // live-URL path already falls back to Wayback; this is the reverse.
        // archiveFirst callers must never reach the publisher, so not for them.
        if (archived.content || archiveFirst) return archived;
        console.log('[CitationVerifier] Archive fetch failed, trying the original URL');
        const live = await fetchViaProxyWithRetry(archiveInfo.originalUrl, pageNum, workerBase, archiveInfo.originalUrl, onRequest, timeoutMs, retry, hostGate);
        // Both failed: report the archive's error, since that is the URL the
        // citation pointed at.
        return live.content ? live : archived;
    }

    if (archiveFirst) {
        const waybackUrl = await findWaybackSnapshot(url, onRequest, waybackTimeoutMs, hostGate);
        if (!waybackUrl) {
            return { content: null, error: 'No Wayback snapshot available for this URL', status: null };
        }
        return fetchViaProxyWithRetry(waybackUrl, pageNum, workerBase, url, onRequest, timeoutMs, retry, hostGate);
    }

    // Retried before the Wayback fallback on purpose: a 502 from our own proxy
    // says nothing about whether the publisher is reachable, so falling back to
    // an archive snapshot on that basis would substitute a worse source for a
    // live one that was never actually tried.
    const result = await fetchViaProxyWithRetry(url, pageNum, workerBase, url, onRequest, timeoutMs, retry, hostGate);

    if (!result.content) {
        const waybackUrl = await findWaybackSnapshot(url, onRequest, waybackTimeoutMs, hostGate);
        if (waybackUrl) {
            console.log('[CitationVerifier] Live fetch failed, trying Wayback snapshot');
            return fetchViaProxyWithRetry(waybackUrl, pageNum, workerBase, url, onRequest, timeoutMs, retry, hostGate);
        }
    }

    return result;
}

function logVerification(payload, { workerBase = 'https://publicai-proxy.alaexis.workers.dev' } = {}) {
    // Caller supplies the payload object; build it with buildLogPayload()
    // from core/feedback.js so the keys line up with the Neon columns.
    try {
        fetch(`${workerBase}/log`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        }).catch(() => {});
    } catch (e) {
        // logging should never break the main flow
    }
}

// Ratings and talk-page pointers. Unlike logVerification this resolves, so the
// UI can tell the user whether their rating actually landed — a silent no-op
// on a button the user deliberately pressed would be worse than an error.
function postFeedback(payload, { workerBase = 'https://publicai-proxy.alaexis.workers.dev' } = {}) {
    return fetch(`${workerBase}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    }).then(res => {
        if (!res.ok) throw new Error(`Feedback failed: HTTP ${res.status}`);
        return true;
    });
}

// --- core/feedback.js ---
// Feedback helpers: the check identifier and the verification-log payload.
//
// Every verification mints a short `check_id` client-side, at the moment the
// verdict is parsed. Client-side rather than server-assigned so that logging
// stays fire-and-forget — nothing has to await a round trip before the
// feedback controls attached to a result become usable, and the id still
// exists if the log write failed outright.
//
// The id is what lets a later rating or talk-page comment point back at the
// exact check it is about. Collision risk is 32 bits against a low-volume,
// human-paced event stream; a duplicate would mean one rating attaches to the
// wrong row, which is not worth a longer id in the UI or the section heading.
//
// Inlined into main.js between <core-injected> markers, and importable from
// tests.

// Where comments go. Deliberately the script's main talk page rather than a
// dedicated feedback subpage: volume is low, it is the address already
// advertised in the report footer, and concentrating discussion is worth more
// than tidiness. If it ever gets noisy, archiving is a bot config change
// rather than a redesign.
const FEEDBACK_TALK_PAGE = 'User talk:Alaexis/AI_Source_Verification';

// A one-line page whose entire content is `$1`. It exists only because
// MediaWiki will not accept body text directly in an edit URL; see
// buildCommentUrl(). Nothing about it needs to change when the section layout
// does.
const FEEDBACK_PRELOAD_PAGE = 'User:Alaexis/AI_Source_Verification/feedback-preload';

// Claim text and LLM rationale are unbounded in principle — a pathological
// source or a runaway model response shouldn't push a multi-megabyte row into
// the log table. Both are stored for interpretation, not verbatim archival.
const MAX_LOGGED_TEXT = 2000;

function truncateForLog(value, max = MAX_LOGGED_TEXT) {
    if (value == null) return null;
    const s = String(value).trim();
    if (!s) return null;
    return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

// MediaWiki revision ids are positive integers. Normalising to a number (or
// null) rather than passing whatever the caller had keeps the log column
// numeric, and — because every consumer stringifies the result of this — makes
// the id inert wikitext by construction, with no separate escaping step to
// forget. `wgRevisionId` is 0 on a page that has no revision (a preview, a
// special page), which is not a revision and must not be recorded as one.
function normalizeRevisionId(value) {
    if (value == null) return null;
    const s = String(value).trim();
    if (!/^\d+$/.test(s)) return null;
    const n = Number(s);
    return Number.isSafeInteger(n) && n > 0 ? n : null;
}

// 8 hex characters. `source` is injectable so tests can pin the output;
// production passes nothing and picks up the ambient Web Crypto.
function newCheckId(source) {
    const c = source ?? (typeof crypto !== 'undefined' ? crypto : null);
    if (c && typeof c.randomUUID === 'function') {
        return c.randomUUID().replace(/-/g, '').slice(0, 8);
    }
    if (c && typeof c.getRandomValues === 'function') {
        const buf = c.getRandomValues(new Uint8Array(4));
        return Array.from(buf, b => b.toString(16).padStart(2, '0')).join('');
    }
    // Neither API available (very old browser, exotic sandbox). Ratings and
    // comments still work; ids are merely less uniformly distributed.
    return Math.floor(Math.random() * 0x100000000).toString(16).padStart(8, '0');
}

// Shapes the POST /log body. Field names are snake_case to match the Neon
// columns directly, so the worker can insert without a translation layer.
function buildLogPayload(fields = {}) {
    return {
        check_id:        fields.checkId ?? null,
        // 'source' for a single citation, 'group' for the collective verdict
        // over an adjacent-citation group. Without it a group row is
        // indistinguishable from a solo row whose source couldn't be fetched:
        // both carry a null source_url.
        kind:            fields.kind ?? 'source',
        article_url:     fields.articleUrl ?? null,
        article_title:   fields.articleTitle ?? null,
        // The article revision the check ran against. Without it a logged
        // verdict is not reproducible: the page it describes is a moving
        // target, so a disagreement about the verdict can't be separated from
        // an edit to the claim, and two model versions can't be compared
        // because they were never shown the same text.
        revision_id:     normalizeRevisionId(fields.revisionId),
        citation_number: fields.citationNumber ?? null,
        source_url:      fields.sourceUrl ?? null,
        provider:        fields.provider ?? null,
        model:           fields.model ?? null,
        verdict:         fields.verdict ?? null,
        // Sent as `confidence` — not renamed to match `supportScore` — because
        // it must line up with the Neon `verification_logs.confidence` column
        // (see docs/worker-logging-reference.md). Renaming the wire/column
        // name is a separate DB migration; this only renames the internal name.
        confidence:      fields.supportScore ?? null,
        reason_type:     fields.reasonType ?? null,
        // Without these two a thumbs-down is uninterpretable: you know the
        // check was wrong but not what it claimed or why it decided that.
        claim_text:      truncateForLog(fields.claimText),
        llm_comments:    truncateForLog(fields.comments),
        // The passage the model quoted from the source, and the result of
        // checking it against that source (see core/quote.js). Logged
        // together and unconditionally: an unverified quote is exactly the
        // row worth inspecting later, so unlike the UI — which hides it — the
        // log keeps it and lets quote_status say what it is. '' means no
        // quote was offered, which is the correct answer for an omission or
        // an unavailable source.
        source_quote:    truncateForLog(fields.sourceQuote),
        quote_status:    fields.quoteStatus ?? null,
    };
}

// Shapes the POST /feedback body. A row may carry a rating, a corrected
// verdict, a pointer to a talk-page section, or any combination — the comment
// flow sends a wiki_section with no rating, the thumbs send a rating with no
// section, and a thumbs-down that then gets commented on sends both.
//
// No username: the sidebar promises that results are logged without recording
// who ran them, and a rating is part of that promise. A talk-page comment is
// signed, but that signature lives on the wiki, not in this table.
function buildFeedbackPayload(fields = {}) {
    return {
        check_id:          fields.checkId ?? null,
        rating:            fields.rating ?? null,
        corrected_verdict: fields.correctedVerdict ?? null,
        wiki_section:      fields.wikiSection ?? null,
        // Random per-browser token from localStorage. Dedupes repeat clicks
        // and gives a rough distinct-user count; it is not derived from
        // anything about the user.
        client_id:         fields.clientId ?? null,
    };
}

// Wraps machine-inserted text so it can't be read as wikitext. Whitespace is
// collapsed because these land inline in a bullet list.
function nowikiWrap(text) {
    const s = String(text ?? '')
        .replace(/<\s*\/?\s*nowiki\s*\/?\s*>/gi, '')
        // Removing a tag can join two fragments into a new closing tag.
        // Escape any such tag in one pass, without stripping text again.
        .replace(/<(?=\s*\/?\s*nowiki\b)/gi, '&lt;')
        .replace(/\s+/g, ' ')
        .trim();
    return s ? `<nowiki>${s}</nowiki>` : '';
}

// Both the heading and the trailing HTML comment identify the same check.
function talkCheckId(id) {
    return String(id ?? '').replace(/[^\w-]/g, '').replace(/-{2,}/g, '-') || 'unknown';
}

// MediaWiki titles cannot contain = < > [ ] { } | # _, so an article title is
// already safe to drop into a heading; collapsing whitespace is enough. The
// citation number comes from DOM text, so it gets filtered.
//
// No brackets of any kind in the heading. It used to read
// `Feedback: Foo [12] (check abc)`, and square brackets make a section
// impossible to wikilink to — `[[Page#Feedback: Foo [12] (check abc)]]` ends
// the link at the first `]` — so editors had to hand-edit the anchor to
// point anyone at a report. Parentheses link fine but went too, so the
// heading is one plain comma-separated phrase (asked for on the talk page's
// "Open questions" thread).
function buildTalkSectionTitle({ articleTitle, citationNumber, checkId } = {}) {
    const title = String(articleTitle ?? '').replace(/\s+/g, ' ').trim() || 'Unknown article';
    const num = String(citationNumber ?? '').replace(/[^\w.,\s-]/g, '').replace(/\s+/g, ' ').trim();
    const id = talkCheckId(checkId);
    return `Feedback: ${title}${num ? `, citation ${num}` : ''}, check ${id}`;
}

// Title of the collapsed box holding the tool's own output, and the label
// introducing the editor's prose. Exported because they are the seam between
// this layout and anything reading it back — the talk-page scraper tells
// machine context from human text by these two strings.
const CHECK_DETAILS_TITLE = 'Check details';
const EDITOR_EXPLANATION_LABEL = "Editor's explanation";

// A talk-page section, split by who wrote what: everything the tool produced
// is collapsed behind {{hidden begin}}, and everything the editor supplies —
// the corrected verdict and their explanation — stays visible. A reader
// scanning the talk page sees the human argument; the machine context is one
// click away when they want to check it.
//
// The begin/end template pair is deliberate. {{collapse|...}} would make the
// bullets a template *parameter*, where a stray | or = in a source URL
// silently truncates the box; as body text between two templates they are
// inert. {{cot}}/{{cob}} is also wrong here — it renders "the following
// discussion is closed", and this was never a discussion.
//
// It is preloaded into Wikipedia's own new section form rather than posted by
// the script, so this text is a starting point the editor sees and can
// change, not a finished comment.
//
// The check id appears twice on purpose: in the heading, where a human reading
// the talk page can see which check is under discussion, and in a trailing
// HTML comment, which is what the talk-page scraper can match on without
// having to parse headings. HTML comments are also how the "write here"
// guidance is delivered — visible in the edit box, invisible once published.
//
// The body ends with exactly one signature (SIGNATURE), after the editor's
// explanation. Four tildes are not text: they are an instruction to
// MediaWiki's pre-save transform, and they are safe only where the save that
// publishes them runs that transform over them. The classic wikitext form
// does, always. DiscussionTools' new topic tool may not: it signs for the
// editor itself, and preloaded tildes can reach the saved page intact, where
// the *next* account to save the page, for any reason, gets its name stamped
// in. That is what happened to check 4d9d0118, which a passing bot signed.
// So buildCommentUrl() always opens the classic form (`dtenable=0`), and the
// signature is preloaded only on that condition.
//
// For a while (2026-08 to 2026-12) the body carried no signature at all, on
// the belief that the new topic tool was what opened. It wasn't: every
// section opened from the Comment button in that time was saved by the
// classic editor (edit tag `wikieditor`), which signs nothing for you, and
// most went unsigned.
//
// The guidance comment spells "signature" in words: tildes inside an HTML
// comment are expanded too, so a second set there would sign the section
// twice, invisibly.
const SIGNATURE = '~~~~';

function buildTalkSectionBody(fields = {}) {
    const {
        articleUrl, articleTitle, citationNumber, claimText, sourceUrl,
        verdict, comments, providerName, model, correctedVerdict, checkId,
        revisionId, revisionUrl, scriptVersion,
    } = fields;

    const clean = v => String(v ?? '').replace(/\s+/g, ' ').trim();
    // Leave ordinary numbers and verdicts readable in the edit box.
    // A citation label comes from the article and a verdict from the model.
    const inlineText = value => {
        const text = clean(value);
        return /^[A-Za-z0-9 .,()-]*$/.test(text) ? text : nowikiWrap(text);
    };
    // The article is named, not linked. The revision permalink below is the
    // link that matters, and the URL the userscript passes was built from
    // origin + pathname, which on an index.php?title=…&oldid=… page is just
    // /w/index.php: a link to the Main Page (check 9a57375b).
    const title = clean(articleTitle);
    const label = title || (articleUrl ? encodeURI(clean(articleUrl)) : '');
    const toolLines = [];

    if (label) {
        const cite = inlineText(citationNumber);
        // The revision is what makes the report reproducible, and it belongs
        // on the Article line because it is a property of the article, not of
        // the check: without it a reader arriving at this section a month
        // later cannot tell whether they are looking at the text the tool
        // read. Linked when the caller supplied a permalink, bare otherwise —
        // the number alone still identifies the revision.
        const rev = normalizeRevisionId(revisionId);
        const revText = rev === null ? '' : (revisionUrl
            ? `[${encodeURI(String(revisionUrl))} ${rev}]`
            : String(rev));
        toolLines.push(`* '''Article:''' ${label}${cite ? `, citation [${cite}]` : ''}${revText ? `, revision ${revText}` : ''}`);
    }
    if (sourceUrl) {
        // encodeURI neutralises {{ }} (the one wikitext construct a citation
        // URL could plausibly smuggle in) while leaving the link clickable.
        toolLines.push(`* '''Source:''' ${encodeURI(String(sourceUrl))}`);
    }
    if (verdict) {
        // The script version beside the model: the two together say what
        // produced the verdict, and an editor who pinned an older version
        // (CHANGELOG.md) may be reporting something already changed.
        const by = [clean(providerName), clean(model)].filter(Boolean).join(', ');
        const ver = clean(scriptVersion);
        const made = [by, ver ? `Source Verifier ${ver}` : ''].filter(Boolean).join('; ');
        toolLines.push(`* '''Tool's verdict:''' ${inlineText(verdict)}${made ? ` (${made})` : ''}`);
    }
    const claim = nowikiWrap(claimText);
    if (claim) toolLines.push(`* '''Claim checked:''' ${claim}`);
    const reasoning = nowikiWrap(comments);
    if (reasoning) toolLines.push(`* '''Tool's reasoning:''' ${reasoning}`);

    const blocks = [];

    if (toolLines.length) {
        blocks.push([
            `{{hidden begin|title=${CHECK_DETAILS_TITLE}}}`,
            ...toolLines,
            '{{hidden end}}',
        ].join('\n'));
    }
    // The editor's, not the tool's, so it stays outside the box — on a
    // thumbs-down this line is the disagreement itself, and burying it would
    // leave the visible section saying nothing.
    if (correctedVerdict) {
        blocks.push(`'''Editor says it should be:''' ${clean(correctedVerdict)}`);
    }
    // Label, guidance and signature share a line so that writing at the
    // obvious spot — after the invisible comment — renders as
    // "Editor's explanation: <prose> <signature>" rather than leaving a bold
    // heading dangling above the text. See SIGNATURE above for why the
    // signature is safe to preload here and only here.
    blocks.push(
        `'''${EDITOR_EXPLANATION_LABEL}:''' <!-- Write your explanation here, before the signature, then publish. --> ${SIGNATURE}`,
        `<!-- source-verifier check: ${talkCheckId(checkId)} -->`,
    );

    return blocks.join('\n\n');
}

// The URL that opens Wikipedia's own "add new section" form with the context
// already in the edit box.
//
// A URL can name the page and set the heading, but there is no parameter for
// body text — hence preload, which starts the edit box off with the contents
// of another page, substituting $1, $2… from preloadparams. FEEDBACK_PRELOAD_PAGE
// contains nothing but `$1`, so the whole body travels as one parameter and
// buildTalkSectionBody stays the only place the layout is defined. That page
// never needs to change.
//
// `dtenable=0` keeps DiscussionTools' new topic tool out, so the classic form
// opens and its save expands the preloaded signature (see SIGNATURE). Don't
// drop it while the body carries one.
function buildCommentUrl(fields = {}, {
    wikiBase = 'https://en.wikipedia.org/w/index.php',
    talkPage = FEEDBACK_TALK_PAGE,
    preloadPage = FEEDBACK_PRELOAD_PAGE,
} = {}) {
    const params = new URLSearchParams();
    params.set('title', talkPage);
    params.set('action', 'edit');
    params.set('section', 'new');
    params.set('dtenable', '0');
    params.set('preloadtitle', buildTalkSectionTitle(fields));
    params.set('preload', preloadPage);
    params.set('preloadparams[]', buildTalkSectionBody(fields));
    return `${wikiBase}?${params.toString()}`;
}

// --- core/severity.js ---
// Severity pass: for a claim the verifier already flagged, how much does the
// failure matter?
//
// A second, separate model call — the verdict prompt in core/prompts.js is
// tuned against the benchmark and stays untouched. The model splits the claim
// into subclaims and labels each one: what the source does with it
// (supported / absent / contradicted), and whether it is central to the
// sentence. tierFor() turns that, plus whether all the evidence was read
// (a truncated source, or a cited source that could not be fetched), into
// a tier. The model is never asked for a number or for a severity directly:
// categories calibrate far better than scores, and a tier computed from
// observable labels can be explained to a volunteer ("a central fact is
// contradicted") where a model's 0.73 cannot.
//
// Rationale and the alternatives rejected:
// docs/design-plans/2026-09-24-severity-ranking-for-flagged-claims.md.
//
// Shared by the batch pipeline (service/severity-assessor.js) and the
// userscript (inlined into main.js by scripts/sync-main.js, behind the
// off-by-default "Rank problems by severity" setting). runSeverityPass() is
// the one sequence both run; each front end only decides what a thrown error
// means for it.


// Bump whenever the prompt text changes, same contract as PROMPT_VERSION:
// tests/severity.test.js pins a hash of the prompt against it.
const SEVERITY_PROMPT_VERSION = 's1';

const SUBCLAIM_STATUSES = Object.freeze({
    SUPPORTED: 'supported',
    ABSENT: 'absent',
    CONTRADICTED: 'contradicted',
});
const STATUS_VALUES = new Set(Object.values(SUBCLAIM_STATUSES));

// Only flags are ranked; a SUPPORTED or SOURCE UNAVAILABLE verdict has
// nothing to rank.
const SEVERITY_VERDICTS = new Set(['NOT SUPPORTED', 'PARTIALLY SUPPORTED']);

// Whether a verified finding gets a severity pass at all. Takes anything with
// a `verdict` field: a batch verification or a userscript report result.
function needsSeverity(verification) {
    return Boolean(verification) && SEVERITY_VERDICTS.has(verification.verdict);
}

// Most urgent first. Strings rather than 1/2/3 so a CSV cell reads on its own.
const SEVERITY_TIERS = Object.freeze({
    // A central subclaim is contradicted by the source.
    CENTRAL_CONTRADICTED: 'T1',
    // A central subclaim is absent from a source read in full, or a
    // peripheral one is contradicted.
    CENTRAL_ABSENT: 'T2',
    // Only peripheral subclaims are absent — the "minor detail" case.
    PERIPHERAL_ABSENT: 'T3',
    // Only absences, and the source was cut off at a fetch cap: the missing
    // text may simply be past the cutoff.
    DISCOUNTED: 'discounted',
    // The second pass found every subclaim supported, contradicting the
    // first pass's flag. The likeliest false positives.
    DISAGREEMENT: 'disagreement',
});
const SEVERITY_TIER_ORDER = Object.freeze([
    SEVERITY_TIERS.CENTRAL_CONTRADICTED,
    SEVERITY_TIERS.CENTRAL_ABSENT,
    SEVERITY_TIERS.PERIPHERAL_ABSENT,
    SEVERITY_TIERS.DISCOUNTED,
    SEVERITY_TIERS.DISAGREEMENT,
]);

function generateSeveritySystemPrompt() {
    return `You help Wikipedia volunteers decide which citation problems to fix first. You are given a claim from a Wikipedia article, the text of the source cited for it, and where the claim sits in the article.

Split the claim into subclaims, then label each one.

Subclaims:
- A subclaim is one separate factual assertion: who, what, when, where, how many, what kind. Most claims have one to four.
- Use the claim's own wording, in the claim's language. Do not add anything the claim does not say.
- Do not split off words that assert nothing checkable.

For each subclaim, "status":
- "supported": the source states it, or it follows directly from what the source states.
- "absent": the source does not address it.
- "contradicted": the source states something incompatible with it.
Decide status ONLY from the source text. Never use outside knowledge. Never use the article context as evidence: other sentences in the paragraph have their own citations.

For each subclaim, "central":
- true if it is the point of the sentence: changing or removing it would change what the sentence tells the reader.
- false if it is a peripheral detail: a qualifier, a secondary date, an incidental descriptor, a middle name.
- Use the article title, section and paragraph to judge this. Every claim has at least one central subclaim.

Respond with JSON only:
{"subclaims": [{"text": "<subclaim>", "status": "supported|absent|contradicted", "central": true|false}]}

Example:
Article: Riverside Bridge
Section: History
Claim: "The bridge, designed by engineer Anna Holt, opened in 1998."
Source says it opened in August 2002 and names Holt as its designer, with no mention of her profession.
{"subclaims": [{"text": "The bridge opened in 1998", "status": "contradicted", "central": true}, {"text": "The bridge was designed by Anna Holt", "status": "supported", "central": true}, {"text": "Anna Holt is an engineer", "status": "absent", "central": false}]}`;
}

/**
 * @param {object} args
 * @param {string} args.claimText
 * @param {string} args.sourceInfo - Source content as fetched (the same string
 *   the verdict call was given); extractSourceText() strips the fetch header.
 * @param {string} [args.articleTitle]
 * @param {string|null} [args.sectionTitle] - null means the lead.
 * @param {string|null} [args.paragraphText]
 *
 * The first-pass verdict is deliberately NOT passed. Shown a flag, the model
 * tends to find a failure to agree with it, and then the "disagreement" tier
 * — the second pass finding nothing wrong — stops meaning anything.
 */
function generateSeverityUserPrompt({ claimText, sourceInfo, articleTitle, sectionTitle, paragraphText }) {
    const lines = [];
    if (articleTitle) lines.push(`Article: ${articleTitle}`);
    lines.push(`Section: ${sectionTitle || '(lead section)'}`);
    if (paragraphText) lines.push(`Paragraph (context only, not evidence): ${paragraphText}`);
    lines.push('', `Claim: "${claimText}"`, '', 'Source text:', extractSourceText(sourceInfo || ''));
    return lines.join('\n');
}

function extractJson(text) {
    const trimmed = (text || '').trim();
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (fenced) return fenced[1].trim();
    // Some models answer with the bare subclaim array. Checked before the
    // brace match, which would otherwise grab just the first element.
    if (trimmed.startsWith('[')) return trimmed;
    const braces = trimmed.match(/\{[\s\S]*\}/);
    return braces ? braces[0] : trimmed;
}

/**
 * Parses the severity response. Returns { ok: true, subclaims } or
 * { ok: false, error }.
 *
 * Strict about status (an unknown status can't be tiered, and guessing one
 * would silently move a finding between tiers) and lenient about the rest:
 * a subclaim with no usable `central` is treated as central, which can only
 * rank a finding higher, never bury it.
 */
function parseSeverityResult(text) {
    let parsed;
    try {
        parsed = JSON.parse(extractJson(text));
    } catch {
        return { ok: false, error: 'parse_error' };
    }
    const raw = Array.isArray(parsed) ? parsed : parsed?.subclaims;
    if (!Array.isArray(raw) || raw.length === 0) return { ok: false, error: 'no_subclaims' };

    const subclaims = [];
    for (const item of raw) {
        const status = String(item?.status ?? '').trim().toLowerCase();
        if (!STATUS_VALUES.has(status)) return { ok: false, error: 'bad_status' };
        subclaims.push({
            text: String(item?.text ?? '').trim(),
            status,
            central: item?.central === false || item?.central === 'false' ? false : true,
        });
    }
    return { ok: true, subclaims };
}

/**
 * The tier for a flagged finding.
 *
 * Truncation discounts absence only. A contradiction survives it — the
 * conflicting passage is in the part that was read — but "the source doesn't
 * mention it" means nothing when most of the source was never seen: truncated
 * rows falsely report failure on 18.4% of benchmark calls
 * (docs/benchmark-ground-truth-audit-2026-09-06.md).
 *
 * `unreadSources` is the same case one level up: another source cited for the
 * same claim (an adjacent-citation group) could not be fetched, so a subclaim
 * absent from what was read may be in the source nobody read. It discounts
 * exactly as truncation does. See hasUnreadSource() in core/groups.js.
 *
 * BLP is not a tier input; it orders findings within a tier (compareSeverity).
 */
function tierFor({ subclaims, sourceTruncated = false, unreadSources = false }) {
    const failing = subclaims.filter(s => s.status !== SUBCLAIM_STATUSES.SUPPORTED);
    if (failing.length === 0) return SEVERITY_TIERS.DISAGREEMENT;

    const has = (status, central) => failing.some(s => s.status === status && s.central === central);
    const { CONTRADICTED, ABSENT } = SUBCLAIM_STATUSES;

    if (has(CONTRADICTED, true)) return SEVERITY_TIERS.CENTRAL_CONTRADICTED;
    if (has(CONTRADICTED, false)) return SEVERITY_TIERS.CENTRAL_ABSENT;
    if (sourceTruncated || unreadSources) return SEVERITY_TIERS.DISCOUNTED;
    if (has(ABSENT, true)) return SEVERITY_TIERS.CENTRAL_ABSENT;
    return SEVERITY_TIERS.PERIPHERAL_ABSENT;
}

/**
 * One severity pass over one flagged finding: the no-call shortcuts, then the
 * model call, the parse and tierFor().
 *
 * @param {object} args
 * @param {string} args.claimText
 * @param {string} args.sourceInfo - The exact source text the verdict was
 *   reached on (a solo citation's fetched content, or a group's assembled
 *   text), so the two passes see identical evidence.
 * @param {boolean} [args.sourceTruncated]
 * @param {boolean} [args.unreadSources] - Another source cited for the claim
 *   could not be fetched; discounts absence like truncation (tierFor()).
 * @param {string} [args.verdict] - The first-pass verdict. Read only for the
 *   shortcut below; it is never shown to the model.
 * @param {string|null} [args.reasonType]
 * @param {string} [args.articleTitle]
 * @param {string|null} [args.sectionTitle]
 * @param {string|null} [args.paragraphText]
 * @param {object} deps
 * @param {Function} deps.callModel - (systemPrompt, userContent) => { text, usage }.
 * @param {object} [deps.retry] - core/retry.js withRetry() options.
 *
 * Returns { tier, subclaims, error, usage, promptVersion }. promptVersion is
 * set only when the model was actually asked, so a finding records which
 * prompt produced its labels and not a version for a call that never ran.
 * An unparseable answer comes back as { tier: null, error }; a failed model
 * call (after retries) throws, because what it means differs per front end —
 * the batch halts on a spent API key, the userscript just leaves one card
 * unranked.
 */
async function runSeverityPass({
    claimText, sourceInfo, sourceTruncated = false, unreadSources = false, verdict, reasonType,
    articleTitle, sectionTitle, paragraphText,
}, { callModel, retry = {} } = {}) {
    if (typeof callModel !== 'function') {
        throw new TypeError('runSeverityPass requires a callModel(systemPrompt, userContent) function');
    }

    // No model call for a pure omission on partly-read evidence: every
    // subclaim the first pass could not find would be "absent", and tierFor()
    // discounts absence on a truncated source or beside an unread one,
    // whatever the labels say. The second pass could in principle turn up a
    // contradiction the first missed, but paying a call per such omission for
    // that is poor value.
    if ((sourceTruncated || unreadSources) && verdict === 'NOT SUPPORTED' && reasonType === 'omission') {
        return { tier: SEVERITY_TIERS.DISCOUNTED, subclaims: null, error: null, usage: null };
    }
    if (!sourceInfo) {
        return { tier: null, subclaims: null, error: 'no_source', usage: null };
    }

    const systemPrompt = generateSeveritySystemPrompt();
    const userContent = generateSeverityUserPrompt({ claimText, sourceInfo, articleTitle, sectionTitle, paragraphText });
    const response = await withRetry(() => callModel(systemPrompt, userContent), retry);

    const parsed = parseSeverityResult(response.text);
    const asked = { usage: response.usage ?? null, promptVersion: SEVERITY_PROMPT_VERSION };
    if (!parsed.ok) {
        return { tier: null, subclaims: null, error: parsed.error, ...asked };
    }
    return {
        tier: tierFor({ subclaims: parsed.subclaims, sourceTruncated, unreadSources }),
        subclaims: parsed.subclaims,
        error: null,
        ...asked,
    };
}

/**
 * Sort comparator over findings: tier, then a claim the knowledge check
 * doubts (`knowledgeDoubted: true`, core/knowledge-check.js) first, then BLP
 * first, then lower first-pass support score first. Findings with no tier
 * (not flagged, the pass failed, or it was not run) sort last, doubted ones
 * first among them.
 *
 * The doubt breaks ties within a tier and never lifts a finding over a more
 * serious tier. The tier rests on the source, which an editor can read; the
 * doubt is the model's own belief, unchecked, and on the flagged claims it
 * was measured on it was as often wrong as right
 * (docs/design-plans/2026-11-27-knowledge-check-for-flagged-claims.md). It
 * comes before BLP because it is evidence about this finding, where BLP is
 * about the harm if it is real.
 */
function compareSeverity(a, b) {
    const rank = f => {
        const i = SEVERITY_TIER_ORDER.indexOf(f.severityTier);
        return i === -1 ? SEVERITY_TIER_ORDER.length : i;
    };
    return (rank(a) - rank(b))
        || ((b.knowledgeDoubted === true) - (a.knowledgeDoubted === true))
        || ((b.isBlp === true) - (a.isBlp === true))
        || ((a.supportScore ?? 101) - (b.supportScore ?? 101));
}

// --- core/lead-check.js ---
// The lead check: every lead sentence against the article body.
//
// A lead summarizes the body, so per WP:LEADCITE a lead statement needs no
// citation of its own as long as the body covers it. This check asks exactly
// that, for every lead sentence, whether or not it carries a citation and
// whatever the claim scope. It is independent of the citation checks: a
// sentence that fails both is reported by both, because the two fixes differ
// (a better source; content added to the body). Design:
// docs/design-plans/2026-10-22-lead-checks.md.
//
// Its own prompt with its own hash-pinned version, like the severity pass:
// the verdict prompt in core/prompts.js is tuned against the benchmark and
// stays untouched. Same verdict vocabulary, so every consumer reads the
// result the way it reads a citation verdict; only the meaning of "omission"
// shifts, to "not covered in the body".
//
// Shared by the batch pipeline (service/verifier.js's verifyLead()) and the
// userscript (inlined into main.js). runLeadCheck() is the one sequence both
// run; each front end only decides what a thrown error means for it.


// Bump whenever the prompt text changes, same contract as PROMPT_VERSION:
// tests/lead-check.test.js pins a hash of the prompt against it.
const LEAD_PROMPT_VERSION = 'l1';

// What a lead sentence's verdict means for the editor.
const LEAD_OUTCOMES = Object.freeze({
    // SUPPORTED: the body covers it. Nothing to report.
    COVERED: 'covered',
    // PARTIALLY SUPPORTED, or NOT SUPPORTED as an omission: add it to the body.
    NOT_COVERED: 'not_covered',
    // NOT SUPPORTED as a contradiction: the lead and the body disagree.
    CONTRADICTED: 'contradicted',
});

function leadOutcomeFor(verdict, reasonType) {
    const v = canonicalizeVerdict(verdict);
    if (v === VERDICTS.SUPPORTED) return LEAD_OUTCOMES.COVERED;
    if (v === VERDICTS.NOT_SUPPORTED && String(reasonType || '').toLowerCase() === 'contradiction') {
        return LEAD_OUTCOMES.CONTRADICTED;
    }
    if (v === VERDICTS.NOT_SUPPORTED || v === VERDICTS.PARTIALLY_SUPPORTED) return LEAD_OUTCOMES.NOT_COVERED;
    return null;
}

// Sentences per model call. The body is sent with every call, so fewer calls
// are cheaper — but the answer is one JSON item per sentence, and a model
// that reasons before answering spends its output budget on each of them: in
// the 2026-10-22 prototype, 8 sentences in one call to the default provider
// used 15.8k of its 16,384 output tokens. Lift Wing's router clamps output to
// 4,096. First guesses, per provider; LEAD_CHUNK_SIZE_DEFAULT for the rest.
const LEAD_CHUNK_SIZES = Object.freeze({
    liftwing: 3,
    'liftwing-safeguard': 3,
    huggingface: 4,
    publicai: 4,
    claude: 8,
    gemini: 6,
    openai: 8,
});
const LEAD_CHUNK_SIZE_DEFAULT = 4;

function leadChunkSize(provider) {
    return LEAD_CHUNK_SIZES[provider] ?? LEAD_CHUNK_SIZE_DEFAULT;
}

// A body a model rejects as too long is halved and retried, down to this.
// Below it, the remaining sentences are recorded as unchecked rather than
// judged against a body too small to mean anything.
const LEAD_BODY_MIN_CHARS = 10000;

function generateLeadSystemPrompt() {
    return `You are a fact-checking assistant for Wikipedia. The lead section of a Wikipedia article summarizes the rest of the article, its body. You are given the BODY of an article, under its section headings, and numbered STATEMENTS from the same article's lead. For each statement, decide whether the body supports it.

Rules:
- ONLY use the body text provided. Never use outside knowledge. Do not judge whether a statement is true, only whether the body says it.
- A lead summarizes at a higher level of generality than the body. A statement is supported when it is a fair summary of what the body states: a paraphrase, a generalization that follows directly from the body, or facts gathered from several sections together.
- Specific details must actually appear in the body: numbers, dates, names, places, rankings and superlatives ("the first", "the largest"), direct quotations, and evaluations attributed to others ("widely regarded as", "critics praised").
- Search the whole body before deciding the body does not cover a statement: the passage that supports it can sit in any section, including one mainly about something else.
- The lead is given for context only, so you know who or what a statement refers to ("She later moved to Paris"). It is never evidence.
- Names from languages using non-Latin scripts may have several valid romanizations. Do not treat transliteration differences as errors.

Verdicts:
- SUPPORTED: the body states it, or it fairly summarizes what the body states.
- PARTIALLY SUPPORTED: the body supports part of the statement, but a specific detail is missing from the body.
- NOT SUPPORTED: the body does not cover the statement, or contradicts it. Add "reason_type": "contradiction" when the body states something incompatible with the statement (a different date, number, name or outcome), or "omission" when the body does not address it. If both apply, use "contradiction". Do not include reason_type for other verdicts.

The "source_quote" field: copy EXACTLY, character for character, the passage of the body that decides the verdict: the one that supports the statement, or the one that contradicts it. Keep it short, normally one sentence. Never quote a section heading, the lead, or the statement itself. Use "" for omission. It is checked automatically against the body, and a quote that does not appear there verbatim is discarded.

The "section" field: the heading of the section the quote comes from, as written in the body without the = signs, or "" when there is no quote.

Support score guide:
- 80-100: SUPPORTED
- 50-79: PARTIALLY SUPPORTED
- 0-49: NOT SUPPORTED

Respond with a JSON array only, one object per statement, in the order given:
[{"id": <statement number>, "verdict": "<verdict>", "support_score": <number>, "reason_type": "<only for NOT SUPPORTED>", "source_quote": "<passage>", "section": "<heading>", "comments": "<brief explanation, without repeating the quote>"}]

<example>
Article: Morrison Bridge

Article body:
== History ==
The Morrison Bridge project broke ground in 1994. The bridge was opened to traffic in August 2002, four years behind schedule.

== Design ==
It is a cable-stayed bridge with a main span of 300 metres, designed by engineer Anna Holt.

The lead, for context only (it is never evidence):
The Morrison Bridge is a cable-stayed bridge that opened in 2002. It was designed by Anna Holt and cost $200 million. Construction began in 1998. It is the longest bridge in the state.

Statements from the lead to check:
1. "The Morrison Bridge is a cable-stayed bridge that opened in 2002."
2. "It was designed by Anna Holt and cost $200 million."
3. "Construction began in 1998."
4. "It is the longest bridge in the state."

[{"id": 1, "verdict": "SUPPORTED", "support_score": 95, "source_quote": "The bridge was opened to traffic in August 2002, four years behind schedule.", "section": "History", "comments": "History gives the 2002 opening, and Design says it is cable-stayed."},
{"id": 2, "verdict": "PARTIALLY SUPPORTED", "support_score": 60, "source_quote": "It is a cable-stayed bridge with a main span of 300 metres, designed by engineer Anna Holt.", "section": "Design", "comments": "The body names Anna Holt as the designer but gives no cost."},
{"id": 3, "verdict": "NOT SUPPORTED", "reason_type": "contradiction", "support_score": 10, "source_quote": "The Morrison Bridge project broke ground in 1994.", "section": "History", "comments": "The body says construction began in 1994, not 1998."},
{"id": 4, "verdict": "NOT SUPPORTED", "reason_type": "omission", "support_score": 5, "source_quote": "", "section": "", "comments": "The body does not compare it with other bridges in the state."}]
</example>`;
}

/**
 * @param {object} args
 * @param {string} [args.articleTitle]
 * @param {string} args.bodyText - articleBody()'s `text`.
 * @param {Array<{index: number, paragraphIndex: number, text: string}>} args.leadSentences - Every lead sentence, for context.
 * @param {Array<{index: number, text: string}>} args.statements - The ones to check; numbered index + 1.
 */
function generateLeadUserPrompt({ articleTitle, bodyText, leadSentences, statements }) {
    const paragraphs = [];
    for (const s of leadSentences) {
        (paragraphs[s.paragraphIndex ?? 0] ??= []).push(s.text);
    }
    const lead = paragraphs.filter(Boolean).map(p => p.join(' ')).join('\n\n');
    const lines = [];
    if (articleTitle) lines.push(`Article: ${articleTitle}`, '');
    lines.push('Article body:', bodyText, '');
    lines.push('The lead, for context only (it is never evidence):', lead, '');
    lines.push('Statements from the lead to check:');
    for (const s of statements) lines.push(`${s.index + 1}. "${s.text}"`);
    return lines.join('\n');
}

function extractJsonArray(text) {
    const trimmed = (text || '').trim();
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    const body = fenced ? fenced[1].trim() : trimmed;
    const start = body.indexOf('[');
    const end = body.lastIndexOf(']');
    if (start !== -1 && end > start) return body.slice(start, end + 1);
    return body;
}

/**
 * Parses a lead-check response: `{ ok: true, items: Map<id, item> }` or
 * `{ ok: false, error }`. Each item is
 * `{ verdict, reasonType, supportScore, sourceQuote, section, comments }`.
 *
 * Lenient about shape (a bare array, or an object holding one; string ids)
 * and strict about the verdict: only the three a body can give count, and
 * an item with any other is left out, so its sentence is recorded as
 * unchecked rather than guessed.
 */
function parseLeadCheckResult(text) {
    let parsed;
    try {
        parsed = JSON.parse(extractJsonArray(text));
    } catch {
        return { ok: false, error: 'parse_error' };
    }
    const raw = Array.isArray(parsed)
        ? parsed
        : (parsed && typeof parsed === 'object' ? Object.values(parsed).find(Array.isArray) : null);
    if (!Array.isArray(raw)) return { ok: false, error: 'parse_error' };

    const items = new Map();
    for (const item of raw) {
        const id = Number(item?.id);
        const verdict = canonicalizeVerdict(item?.verdict);
        if (!Number.isInteger(id) || ![VERDICTS.SUPPORTED, VERDICTS.PARTIALLY_SUPPORTED, VERDICTS.NOT_SUPPORTED].includes(verdict)) {
            continue;
        }
        const quote = item.source_quote ?? item.sourceQuote ?? item.quote;
        const reasonType = verdict === VERDICTS.NOT_SUPPORTED && item.reason_type
            ? String(item.reason_type).trim().toLowerCase()
            : null;
        items.set(id, {
            verdict,
            reasonType,
            supportScore: Number.isFinite(Number(item.support_score)) ? Number(item.support_score) : null,
            sourceQuote: typeof quote === 'string' ? quote.trim() : '',
            section: typeof item.section === 'string' ? item.section.trim() : '',
            comments: typeof item.comments === 'string' ? item.comments.trim() : '',
        });
    }
    if (items.size === 0) return { ok: false, error: 'no_items' };
    return { ok: true, items };
}

// The section a verified quote is actually in, which beats the model's own
// "section" when they disagree. Falls back to the model's when it names a
// real heading, else null.
function sectionFor(sections, quote, claimed) {
    if (quote) {
        for (const s of sections) {
            if (verifyQuote(s.text, quote).verified) return s.heading;
        }
    }
    const named = sections.find(s => s.heading.toLowerCase() === String(claimed || '').toLowerCase());
    return named ? named.heading : null;
}

function uncheckedResult(sentence, error, bodyTruncated) {
    return {
        index: sentence.index,
        text: sentence.text,
        verdict: null,
        reasonType: null,
        supportScore: null,
        sourceQuote: null,
        quoteStatus: null,
        quoteText: null,
        section: null,
        comments: null,
        outcome: null,
        bodyTruncated,
        usage: null,
        error,
    };
}

/**
 * Checks lead sentences against the body.
 *
 * @param {object} input
 * @param {Array<{index, paragraphIndex, text}>} input.sentences - core/lead.js's leadSentences().
 * @param {object} input.body - core/lead.js's articleBody().
 * @param {string} [input.articleTitle]
 * @param {Array<number>} [input.only] - Sentence indexes to check (default: all).
 *   The rest are still sent as context.
 * @param {object} deps
 * @param {Function} deps.callModel - (systemPrompt, userContent, { kind: 'lead' }) => { text, usage }.
 * @param {string} [deps.systemPrompt] - A localized generateLeadSystemPrompt().
 * @param {number} [deps.chunkSize]
 * @param {object} [deps.retry] - core/retry.js options.
 * @param {Function} [deps.onChunk] - (results so far, sentences total), after each call.
 * @param {Function} [deps.pause] - Awaited between two calls (a rate-limit delay).
 * @param {Function} [deps.shouldAbort] - Checked before each call; true stops
 *   the check, returning the sentences answered so far.
 * @param {Function} [deps.onChunkError] - (error) => an error code to record
 *   that chunk's sentences under, then carry on; or nothing, to throw. It may
 *   throw itself (an auth error that must halt a run). Without it, every
 *   failure but a too-long prompt is thrown, losing the chunks before it.
 *
 * Returns `{ results, bodyChars, bodyTruncated, usage, calls, promptVersion }`,
 * one result per checked sentence, in order:
 * `{ index, text, verdict, reasonType, supportScore, sourceQuote, quoteStatus,
 *    quoteText, section, comments, outcome, bodyTruncated, usage, error }`,
 * `usage` being the sentence's share of its call's tokens.
 * `quoteText` is core/quote.js's verifiedText: the only part a renderer may
 * show. A sentence the model left out, or answered unreadably, has `error`
 * set and no verdict.
 *
 * Two failures are handled here, because both depend on how much is asked
 * at once. A prompt too long for the model is retried with the body halved
 * (down to LEAD_BODY_MIN_CHARS), and later calls keep the smaller body. An
 * answer that ran out of output budget — a reasoning model thinking about
 * every sentence before answering — is retried as two calls of half the
 * sentences each, down to one. Every other failure (an exhausted retry, an
 * auth error, a budget run out on a single sentence) goes to onChunkError,
 * the caller's own policy.
 */
async function runLeadCheck({ sentences, body, articleTitle, only } = {}, {
    callModel, systemPrompt = generateLeadSystemPrompt(), chunkSize = LEAD_CHUNK_SIZE_DEFAULT,
    retry = {}, onChunk, onChunkError, pause, shouldAbort,
} = {}) {
    if (typeof callModel !== 'function') {
        throw new TypeError('runLeadCheck requires a callModel(systemPrompt, userContent) function');
    }
    const usage = { input: 0, output: 0 };
    const empty = { results: [], bodyChars: body?.chars ?? 0, bodyTruncated: Boolean(body?.truncated), usage, calls: 0, promptVersion: LEAD_PROMPT_VERSION };
    if (!body?.text || !Array.isArray(sentences) || sentences.length === 0) return empty;

    const wanted = only ? new Set(only) : null;
    const toCheck = sentences.filter(s => !wanted || wanted.has(s.index));
    const leadText = sentences.map(s => s.text).join(' ');
    const size = Math.max(1, chunkSize);
    let current = body;
    let calls = 0;
    const results = [];

    // A queue rather than a fixed loop: a chunk whose answer ran out of
    // output budget goes back on the front as two halves.
    const queue = [];
    for (let i = 0; i < toCheck.length; i += size) queue.push(toCheck.slice(i, i + size));

    while (queue.length) {
        if (typeof shouldAbort === 'function' && shouldAbort()) break;
        if (calls > 0 && typeof pause === 'function') await pause();
        const chunk = queue.shift();
        let response = null;
        let failure = null;
        let split = false;
        for (;;) {
            const userContent = generateLeadUserPrompt({ articleTitle, bodyText: current.text, leadSentences: sentences, statements: chunk });
            try {
                calls++;
                response = await withRetry(() => callModel(systemPrompt, userContent, { kind: 'lead' }), retry);
                break;
            } catch (error) {
                if (isOutputBudgetError(error) && chunk.length > 1) {
                    const half = Math.ceil(chunk.length / 2);
                    queue.unshift(chunk.slice(0, half), chunk.slice(half));
                    split = true;
                    break;
                }
                if (!isSourceTooLargeError(error)) {
                    const code = typeof onChunkError === 'function' ? onChunkError(error) : null;
                    if (!code) throw error;
                    failure = code;
                    break;
                }
                const smaller = Math.floor(current.chars / 2);
                if (smaller < LEAD_BODY_MIN_CHARS) {
                    failure = 'body_too_large';
                    break;
                }
                current = { ...fitBody(current.sections, { maxChars: smaller, leadText }), totalChars: body.totalChars };
            }
        }
        if (split) continue;

        const truncated = Boolean(current.truncated);
        if (response) {
            usage.input += response.usage?.input || 0;
            usage.output += response.usage?.output || 0;
        }
        const parsed = response ? parseLeadCheckResult(response.text) : null;
        // Each answered sentence carries its share of the call's tokens, the
        // remainder on the first, so per-row token columns still sum to what
        // the calls cost.
        const shareOf = (total, i) => Math.floor(total / chunk.length) + (i === 0 ? total % chunk.length : 0);
        chunk.forEach((sentence, i) => {
            const error = failure || (parsed.ok ? null : parsed.error);
            const item = error ? null : parsed.items.get(sentence.index + 1);
            if (!item) {
                results.push(uncheckedResult(sentence, error || 'missing_from_response', truncated));
                return;
            }
            const quote = verifyQuote(current.text, item.sourceQuote);
            results.push({
                index: sentence.index,
                text: sentence.text,
                verdict: item.verdict,
                reasonType: item.reasonType,
                supportScore: item.supportScore,
                sourceQuote: item.sourceQuote,
                quoteStatus: quote.status,
                quoteText: quote.verifiedText || null,
                section: sectionFor(current.sections, quote.verified ? item.sourceQuote : '', item.section),
                comments: item.comments,
                outcome: leadOutcomeFor(item.verdict, item.reasonType),
                bodyTruncated: truncated,
                usage: {
                    input: shareOf(response.usage?.input || 0, i),
                    output: shareOf(response.usage?.output || 0, i),
                },
                error: null,
            });
        });
        if (typeof onChunk === 'function') onChunk(results, toCheck.length);
    }

    return {
        results,
        bodyChars: current.chars,
        bodyTruncated: Boolean(current.truncated),
        usage,
        calls,
        promptVersion: LEAD_PROMPT_VERSION,
    };
}

// --- core/uncited-check.js ---
// The uncited-text check: uncited body sentences against the model's own
// knowledge.
//
// The other two checks are grounded: a citation is read against its source,
// a lead sentence against the body. An uncited sentence has nothing to be
// read against, so this one asks the model what it knows. That is the weaker
// kind of evidence, and the check is shaped around it:
//
// - It reports exceptions, not verdicts. The model is asked which statements
//   it has a specific reason to think are wrong, and "none" is the expected
//   answer. A statement it doesn't report has no verdict at all: "not
//   reported" is not "checked and fine".
// - It reports few. At most UNCITED_PER_CALL_MAX per call and
//   UNCITED_MAX_FINDINGS per article, ranked by the model's confidence.
// - The action is always the same, and cheap when the model is wrong: find a
//   source for the sentence. Per WP:V that is a fair request for any uncited
//   statement, true or not, so a false alarm costs a citation search, not a
//   correct sentence. The model's idea of the right value is in its comment,
//   never offered as an edit.
//
// Its own prompt with its own hash-pinned version, like the lead and severity
// passes. Shared by the batch (service/verifier.js's verifyUncited()) and
// the userscript (inlined into main.js, so top-level names carry an UNCITED_
// / uncited prefix); runUncitedCheck() is the one sequence.
// Design: docs/design-plans/2026-10-23-uncited-text-check.md.


// Bump whenever the prompt text changes, same contract as PROMPT_VERSION:
// tests/uncited-check.test.js pins a hash of the prompt against it.
// u2 (2026-11-27): the two lines that said none of the statements has a
// citation now say only that citation status is no reason to report one, so
// the one prompt is true of flagged cited claims too (core/knowledge-check.js).
const UNCITED_PROMPT_VERSION = 'u2';

const UNCITED_CONFIDENCE = Object.freeze({ HIGH: 'high', MEDIUM: 'medium' });
const UNCITED_CONFIDENCE_ORDER = [UNCITED_CONFIDENCE.HIGH, UNCITED_CONFIDENCE.MEDIUM];

// What a finding is recorded as. Same verdict vocabulary as every other
// check, so a consumer reads it the way it reads a citation verdict: no
// citation supports the sentence, and the model doubts it.
const UNCITED_VERDICT = 'NOT SUPPORTED';
const UNCITED_REASON_TYPE = 'doubtful';

// Statements the model may report per call. Said in the prompt, and enforced
// on the answer: a model that reports everything is not ranking.
const UNCITED_PER_CALL_MAX = 3;
// Findings kept per article, best first. "Top one or top three things": the
// check is a short list for an editor, not an audit.
const UNCITED_MAX_FINDINGS = 3;

// Statements per call. The answer is short (a few issues at most), but a
// model that reasons first thinks about each statement before answering, and
// Lift Wing's router clamps output to 4,096 tokens. First guesses, per
// provider; an answer that runs out of budget is retried in halves anyway.
const UNCITED_CHUNK_SIZES = Object.freeze({
    liftwing: 8,
    'liftwing-safeguard': 8,
    huggingface: 15,
    publicai: 12,
    claude: 30,
    gemini: 25,
    openai: 30,
});
const UNCITED_CHUNK_SIZE_DEFAULT = 12;

function uncitedChunkSize(provider) {
    return UNCITED_CHUNK_SIZES[provider] ?? UNCITED_CHUNK_SIZE_DEFAULT;
}

// The provider this check runs on for an editor on a free provider: keyless
// Lift Wing Qwen3.8. On the 2026-11-20 smoke test it caught 8 of 9 injected
// errors with no false flag; GLM 5.2 caught 9 with one, too small a gain for
// what it would cost the shared Hugging Face credits. gpt-oss-20b, a free
// provider an editor can pick, flagged 14 of 98 correct sentences on the
// 2026-10-23 run, so a free provider's own model is not used.
const UNCITED_FREE_PROVIDER = 'liftwing';

// The model this check runs on, given the provider the citation checks use:
// that provider's own model when the editor pays for it (a provider that needs
// their own key), else UNCITED_FREE_PROVIDER's. Returns
// `{ provider, model, name }`. docs/design-plans/2026-10-23-uncited-text-check.md.
function uncitedModelFor(providerId) {
    const id = PROVIDERS[providerId]?.requiresKey ? providerId : UNCITED_FREE_PROVIDER;
    const provider = PROVIDERS[id];
    return { provider: id, model: provider.model, name: provider.name };
}

// The paragraph text shown before a chunk's first statement, at most.
const UNCITED_CONTEXT_MAX_CHARS = 1500;

function generateUncitedSystemPrompt() {
    return `You help Wikipedia volunteers find statements that may be factually wrong. You are given numbered STATEMENTS from a Wikipedia article. Judge each statement using your own knowledge, whether or not the article cites a source for it.

Report a statement only when you have a specific reason to believe it is wrong:
- a wrong date, number, name, place, title or ranking;
- events in the wrong order, or attributed to the wrong person, group or work;
- something impossible or implausible on its face, such as an age that does not add up.

Only judge well-established facts: the kind any good reference work on the subject states. Leave obscure details alone (a minor date, a small number, a fact about one building, event or episode that few sources cover). Your memory of those is not reliable enough to correct an encyclopedia.

Rules:
- Report at most ${UNCITED_PER_CALL_MAX} statements. Reporting none is a normal answer: most statements in most articles are correct.
- Never report a statement only because you do not know about it, cannot confirm it, or it may describe events after your knowledge ends. Not knowing something is not a reason to doubt it.
- Never report a statement because of whether it has a citation.
- Do not report opinions, wording, tone, neutrality, or missing detail.
- The article context and the earlier text of each paragraph are there so you know what a statement refers to ("She later moved to Paris"). Report only the numbered statements.
- Names from languages using non-Latin scripts may have several valid romanizations. Do not treat transliteration differences as errors.

For each statement you report:
- "id": its number.
- "excerpt": the words in the statement that are wrong, copied exactly from it. Keep it short.
- "comments": what is wrong and what you believe is correct, in one or two sentences. Decide before you write: never report a statement and then conclude in "comments" that it is correct.
- "confidence": "high" if you are sure it is wrong, "medium" if it is probably wrong. Do not report a statement you are less sure about than that.

Respond with JSON only:
{"issues": [{"id": <statement number>, "excerpt": "<words from the statement>", "comments": "<explanation>", "confidence": "high|medium"}]}
When nothing is wrong, respond with {"issues": []}.

<example>
Article: Eiffel Tower

Opening paragraph, for context:
The Eiffel Tower is a wrought-iron lattice tower on the Champ de Mars in Paris, France.

Section: History
Statements to check:
1. "The tower was completed in 1899 as the entrance arch to the World's Fair."
2. "Its design is credited to Maurice Koechlin and Émile Nouguier, two engineers working for Gustave Eiffel's company."
3. "A small plaque near the north pillar lists the workers who maintained the elevators in the 1950s."

{"issues": [{"id": 1, "excerpt": "completed in 1899", "comments": "The tower was completed in 1889, as the entrance arch to the 1889 Exposition Universelle, not in 1899.", "confidence": "high"}]}
</example>`;
}

/**
 * The comment-language directive, for a non-English wiki. Not
 * core/prompts.js's withCommentLanguage(): that one names the verdict
 * prompt's fields (source_quote, verdict, reason_type), which this prompt
 * doesn't have. Same rule otherwise: the explanation in the article's
 * language, the copied text never translated.
 */
function withUncitedCommentLanguage(prompt, { lang, articleLangCode } = {}) {
    const language = COMMENT_LANGUAGE_NAMES[lang];
    if (!language && (!articleLangCode || articleLangCode === 'en')) return prompt;
    const instruction = language
        ? `Write the "comments" field in ${language}.`
        : 'Write the "comments" field in the same language as the statements, not in English.';
    return `${prompt}\n\nLANGUAGE: ${instruction} The "excerpt" field is an exception: copy it from the statement exactly, never translated. Keep the "confidence" values in English (high, medium).`;
}

function uncitedContextBefore(paragraph, start) {
    const text = paragraph.text.slice(0, start).trim();
    if (text.length <= UNCITED_CONTEXT_MAX_CHARS) return text;
    return `…${text.slice(text.length - UNCITED_CONTEXT_MAX_CHARS).trimStart()}`;
}

/**
 * @param {object} args
 * @param {string} [args.articleTitle]
 * @param {string} [args.opening] - core/uncited.js's `opening`.
 * @param {Array} args.paragraphs - core/uncited.js's `paragraphs` (text, sectionTitle).
 * @param {Array<{index, paragraphIndex, text, start}>} args.statements - Numbered index + 1.
 */
function generateUncitedUserPrompt({ articleTitle, opening, paragraphs, statements }) {
    const lines = [];
    if (articleTitle) lines.push(`Article: ${articleTitle}`, '');
    if (opening) lines.push('Opening paragraph, for context:', opening, '');
    let section;
    let paragraphIndex = null;
    for (const s of statements) {
        if (s.paragraphIndex !== paragraphIndex) {
            if (paragraphIndex !== null) lines.push('');
            paragraphIndex = s.paragraphIndex;
            const paragraph = paragraphs[paragraphIndex];
            const title = paragraph?.sectionTitle || null;
            if (title !== section) {
                section = title;
                if (title) lines.push(`Section: ${title}`);
            }
            const context = paragraph ? uncitedContextBefore(paragraph, s.start ?? 0) : '';
            if (context) lines.push('Earlier in the paragraph, for context:', context);
            lines.push('Statements to check:');
        }
        lines.push(`${s.index + 1}. "${s.text}"`);
    }
    return lines.join('\n');
}

// The issue list in a model's answer, or null. The answer may wrap its JSON
// in a fence or in prose, and the prose may itself hold brackets or braces
// ("Statement [3] looks wrong: {...}"), so each '{' or '[' is tried as the
// start, up to the last matching closer, until one parses into a list. A
// bare array is accepted too: some models drop the wrapper.
function uncitedIssueList(text) {
    const trimmed = (text || '').trim();
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    const body = fenced ? fenced[1].trim() : trimmed;
    const listOf = parsed => (Array.isArray(parsed)
        ? parsed
        : (parsed && typeof parsed === 'object'
            ? (Array.isArray(parsed.issues) ? parsed.issues : Object.values(parsed).find(Array.isArray))
            : null));
    for (let start = 0; start < body.length; start++) {
        const open = body[start];
        if (open !== '{' && open !== '[') continue;
        const end = body.lastIndexOf(open === '{' ? '}' : ']');
        if (end <= start) continue;
        try {
            const list = listOf(JSON.parse(body.slice(start, end + 1)));
            if (Array.isArray(list)) return list;
        } catch {
            // Not JSON from here; try the next opening bracket.
        }
    }
    return null;
}

/**
 * Parses an uncited-check answer: `{ ok: true, issues }` or
 * `{ ok: false, error: 'parse_error' }`. Each issue is
 * `{ id, excerpt, comments, confidence }`. An empty list is a valid answer.
 *
 * Lenient about shape (`{"issues": [...]}`, a bare array, string ids, prose
 * around the JSON, brackets in that prose) and strict about content: an issue
 * without a usable id, or with a confidence other than high or medium, is
 * left out. A model that reports a statement as "low" confidence was told not
 * to report it at all.
 */
function parseUncitedCheckResult(text) {
    const raw = uncitedIssueList(text);
    if (!raw) return { ok: false, error: 'parse_error' };

    const issues = [];
    for (const item of raw) {
        const id = Number(item?.id);
        const confidence = String(item?.confidence ?? '').trim().toLowerCase();
        if (!Number.isInteger(id) || !UNCITED_CONFIDENCE_ORDER.includes(confidence)) continue;
        const excerpt = item.excerpt ?? item.quote;
        const comments = item.comments ?? item.problem ?? item.reason;
        issues.push({
            id,
            excerpt: typeof excerpt === 'string' ? excerpt.trim() : '',
            comments: typeof comments === 'string' ? comments.trim() : '',
            confidence,
        });
    }
    return { ok: true, issues };
}

/**
 * Where the model's excerpt is in a statement, as a core/quote.js status:
 * `exact`, `normalized` (after folding case, quote style, dashes and
 * whitespace), `not-found`, or `empty`. No minimum length, unlike a source
 * quote: an excerpt is matched inside one sentence, not a whole source, so
 * "1899" found there means something.
 */
function locateExcerpt(sentence, excerpt) {
    const raw = String(excerpt ?? '').trim();
    if (!raw) return QUOTE_STATUSES.EMPTY;
    const text = String(sentence ?? '');
    if (text.includes(raw)) return QUOTE_STATUSES.EXACT;
    const needle = normalizeForMatch(raw);
    if (needle && normalizeForMatch(text).includes(needle)) return QUOTE_STATUSES.NORMALIZED;
    return QUOTE_STATUSES.NOT_FOUND;
}

function uncitedExcerptFound(status) {
    return status === QUOTE_STATUSES.EXACT || status === QUOTE_STATUSES.NORMALIZED;
}

// The statement an issue is about. Its id, unless the excerpt is not in that
// statement and is in exactly one other statement of the call: a model that
// numbered off by one still names the words. An issue whose id is not in the
// call at all, and whose excerpt doesn't settle it, is dropped (null).
function uncitedResolveIssue(issue, statements) {
    const byId = statements.find(s => s.index + 1 === issue.id) ?? null;
    const status = byId ? locateExcerpt(byId.text, issue.excerpt) : QUOTE_STATUSES.NOT_FOUND;
    if (byId && (uncitedExcerptFound(status) || status === QUOTE_STATUSES.EMPTY)) {
        return { statement: byId, excerptStatus: status };
    }
    if (issue.excerpt) {
        const matches = statements
            .map(s => ({ s, status: locateExcerpt(s.text, issue.excerpt) }))
            .filter(m => uncitedExcerptFound(m.status));
        if (matches.length === 1) return { statement: matches[0].s, excerptStatus: matches[0].status };
    }
    return byId ? { statement: byId, excerptStatus: status } : null;
}

/**
 * Orders findings best first: high confidence before medium, then article
 * order. Stable, pure; exported for the tests and for any front end that
 * merges findings itself.
 */
function rankUncitedFindings(findings) {
    return [...findings].sort((a, b) =>
        (UNCITED_CONFIDENCE_ORDER.indexOf(a.confidence) - UNCITED_CONFIDENCE_ORDER.indexOf(b.confidence))
        || (a.index - b.index));
}

/**
 * Checks uncited sentences against the model's knowledge.
 *
 * @param {object} input
 * @param {object} input.uncited - core/uncited.js's uncitedSentences() (or
 *   its plain-data copy): `{ sentences, paragraphs, opening }`.
 * @param {string} [input.articleTitle]
 * @param {object} deps
 * @param {Function} deps.callModel - (systemPrompt, userContent, { kind: 'uncited' }) => { text, usage }.
 * @param {string} [deps.systemPrompt] - A localized generateUncitedSystemPrompt().
 * @param {number} [deps.chunkSize]
 * @param {number} [deps.maxFindings] - Findings kept, best first.
 * @param {object} [deps.retry] - core/retry.js options.
 * @param {Function} [deps.onChunk] - (sentences done so far, answered or not;
 *   sentences total), after each call.
 * @param {Function} [deps.pause] - Awaited between two calls (a rate-limit delay).
 * @param {Function} [deps.shouldAbort] - Checked before each call; true stops
 *   the check, returning what was found so far.
 * @param {Function} [deps.onChunkError] - (error) => an error code to record
 *   that call's sentences under, then carry on; or nothing, to throw. It may
 *   throw itself (an auth error that must halt a run).
 *
 * Returns `{ findings, dropped, unchecked, checked, usage, calls, promptVersion }`:
 * - `findings`: at most `maxFindings`, best first —
 *   `{ index, text, sectionTitle, excerpt, excerptStatus, comments, confidence, usage }`,
 *   `usage` being the finding's share of its call's tokens;
 * - `dropped`: findings past `maxFindings`;
 * - `unchecked`: `{ index, text, sectionTitle, error }` for each sentence of
 *   a call that failed or answered unreadably;
 * - `checked`: sentences whose call answered.
 *
 * As in the lead check, two failures depend on how much is asked at once and
 * are handled here: an answer that ran out of output budget, or a prompt too
 * long for the model, is retried as two calls of half the sentences each,
 * down to one. Every other failure goes to onChunkError.
 */
async function runUncitedCheck({ uncited, articleTitle } = {}, {
    callModel, systemPrompt = generateUncitedSystemPrompt(), chunkSize = UNCITED_CHUNK_SIZE_DEFAULT,
    maxFindings = UNCITED_MAX_FINDINGS, retry = {}, onChunk, onChunkError, pause, shouldAbort,
} = {}) {
    if (typeof callModel !== 'function') {
        throw new TypeError('runUncitedCheck requires a callModel(systemPrompt, userContent) function');
    }
    const usage = { input: 0, output: 0 };
    const sentences = Array.isArray(uncited?.sentences) ? uncited.sentences : [];
    const paragraphs = uncited?.paragraphs ?? [];
    const result = { findings: [], dropped: 0, unchecked: [], checked: 0, usage, calls: 0, promptVersion: UNCITED_PROMPT_VERSION };
    if (sentences.length === 0) return result;

    const size = Math.max(1, chunkSize);
    const queue = [];
    for (let i = 0; i < sentences.length; i += size) queue.push(sentences.slice(i, i + size));
    const found = [];

    while (queue.length) {
        if (typeof shouldAbort === 'function' && shouldAbort()) break;
        if (result.calls > 0 && typeof pause === 'function') await pause();
        const chunk = queue.shift();
        const userContent = generateUncitedUserPrompt({ articleTitle, opening: uncited.opening, paragraphs, statements: chunk });
        let response = null;
        let failure = null;
        try {
            result.calls++;
            response = await withRetry(() => callModel(systemPrompt, userContent, { kind: 'uncited' }), retry);
        } catch (error) {
            if ((isOutputBudgetError(error) || isSourceTooLargeError(error)) && chunk.length > 1) {
                const half = Math.ceil(chunk.length / 2);
                queue.unshift(chunk.slice(0, half), chunk.slice(half));
                continue;
            }
            if (isSourceTooLargeError(error)) {
                failure = 'source_too_large';
            } else {
                failure = typeof onChunkError === 'function' ? onChunkError(error) : null;
                if (!failure) throw error;
            }
        }

        if (response) {
            usage.input += response.usage?.input || 0;
            usage.output += response.usage?.output || 0;
        }
        const parsed = response ? parseUncitedCheckResult(response.text) : null;
        const error = failure || (parsed.ok ? null : parsed.error);
        if (error) {
            for (const s of chunk) {
                result.unchecked.push({ index: s.index, text: s.text, sectionTitle: s.sectionTitle ?? null, error });
            }
        } else {
            result.checked += chunk.length;
            const seen = new Set();
            const issues = [];
            for (const issue of parsed.issues) {
                const resolved = uncitedResolveIssue(issue, chunk);
                if (!resolved || seen.has(resolved.statement.index)) continue;
                seen.add(resolved.statement.index);
                issues.push({ issue, ...resolved });
                if (issues.length === UNCITED_PER_CALL_MAX) break;
            }
            // Each finding carries its share of the call's tokens, the
            // remainder on the first, so per-row token columns still sum to
            // what the calls that found something cost.
            const shareOf = (total, i) => Math.floor(total / issues.length) + (i === 0 ? total % issues.length : 0);
            issues.forEach(({ issue, statement, excerptStatus }, i) => {
                found.push({
                    index: statement.index,
                    text: statement.text,
                    sectionTitle: statement.sectionTitle ?? null,
                    excerpt: issue.excerpt,
                    excerptStatus,
                    comments: issue.comments,
                    confidence: issue.confidence,
                    usage: {
                        input: shareOf(response.usage?.input || 0, i),
                        output: shareOf(response.usage?.output || 0, i),
                    },
                });
            });
        }
        if (typeof onChunk === 'function') onChunk(result.checked + result.unchecked.length, sentences.length);
    }

    const ranked = rankUncitedFindings(found);
    result.findings = ranked.slice(0, Math.max(0, maxFindings));
    result.dropped = ranked.length - result.findings.length;
    return result;
}

// --- core/knowledge-check.js ---
// The knowledge check: flagged cited claims against the model's own knowledge.
//
// Every other check on a cited claim asks whether its source supports it. This
// one asks a second question: does the model, from what it knows, have a
// specific reason to believe the claim is wrong? A claim can fail its source
// and still be true (the source just doesn't say it), and for an editor that
// is a different job: find a better source, not fix the text.
//
// It is the uncited-text check (core/uncited-check.js), applied to flagged
// cited claims: the same prompt (UNCITED_PROMPT_VERSION u2 is worded to be
// true of cited and uncited statements alike), the same parser, chunking and
// excerpt location, run through runUncitedCheck(). Not a second prompt.
//
// Three rules, from docs/design-plans/2026-11-27-knowledge-check-for-flagged-claims.md:
//
// - It reports doubts, not truths. The outcome is DOUBTED or NOT_DOUBTED, and
//   NOT_DOUBTED covers "probably true" and "no idea" together. A doubted
//   claim is promoted; a not-doubted one is left as it is, never labelled
//   "probably true".
// - It is independent. The model sees the claim, the article's title and
//   opening, and the paragraph text before the claim. Never the source, the
//   first verdict or its rationale.
// - The model's knowledge only routes a finding. Its idea of the right value
//   stays in its comment and is never offered as an edit.
//
// Flagged claims go in calls of their own, not mixed with an article's
// uncited sentences: the prompt's limit of UNCITED_PER_CALL_MAX reports per
// call would otherwise be shared between the two, and an uncited sentence
// could crowd out a flagged claim.
//
// Inlined into main.js (scripts/sync-main.js), so top-level names carry a
// KNOWLEDGE_ / knowledge prefix.


const KNOWLEDGE_OUTCOMES = Object.freeze({
    DOUBTED: 'doubted',
    NOT_DOUBTED: 'not_doubted',
    ERROR: 'error',
});
const KNOWLEDGE_OUTCOME_LIST = Object.freeze(Object.values(KNOWLEDGE_OUTCOMES));

// The prompt version a knowledge-check result was made under: the uncited
// check's, since it is the same prompt.
const KNOWLEDGE_PROMPT_VERSION = UNCITED_PROMPT_VERSION;

// Where a claim starts in its paragraph text, so the text before it can go
// with the claim as context. -1 when it can't be found (the paragraph text was
// cut to its maximum length, or extraction differs), in which case no
// paragraph context is sent rather than the wrong one.
function knowledgeClaimStart(paragraphText, claimText) {
    if (!paragraphText || !claimText) return -1;
    return paragraphText.indexOf(claimText);
}

/**
 * Turns flagged claims into runUncitedCheck()'s input.
 *
 * @param {Array<{key, claimText, sectionTitle?, paragraphText?}>} claims - In
 *   article order. `key` is the caller's handle for a claim; two claims with
 *   the same text (a group's members share one claim) become one statement,
 *   and the result is reported under every key.
 * @param {object} [opts]
 * @param {string} [opts.opening] - The article's opening paragraph.
 * @returns {{ uncited: {sentences, paragraphs, opening}, keysByIndex: Array<Array> }}
 */
function knowledgeStatements(claims, { opening = '' } = {}) {
    const sentences = [];
    const paragraphs = [];
    const keysByIndex = [];
    const byText = new Map();
    const paragraphIndexOf = new Map();
    for (const claim of claims || []) {
        const text = String(claim?.claimText ?? '').trim();
        if (!text) continue;
        if (byText.has(text)) {
            keysByIndex[byText.get(text)].push(claim.key);
            continue;
        }
        const sectionTitle = claim.sectionTitle ?? null;
        const paragraphText = claim.paragraphText || '';
        const start = knowledgeClaimStart(paragraphText, text);
        // A claim whose paragraph can't be placed gets a paragraph of its
        // own, holding just the claim: no context, and no context borrowed
        // from a neighbour.
        const paragraphKey = start >= 0 ? `${sectionTitle}\u0000${paragraphText}` : `\u0001${sentences.length}`;
        if (!paragraphIndexOf.has(paragraphKey)) {
            paragraphIndexOf.set(paragraphKey, paragraphs.length);
            paragraphs.push({ index: paragraphs.length, sectionTitle, text: start >= 0 ? paragraphText : text });
        }
        const index = sentences.length;
        byText.set(text, index);
        keysByIndex.push([claim.key]);
        sentences.push({
            index,
            paragraphIndex: paragraphIndexOf.get(paragraphKey),
            sectionTitle,
            text,
            start: start >= 0 ? start : 0,
        });
    }
    return { uncited: { sentences, paragraphs, opening: opening || '' }, keysByIndex };
}

/**
 * Runs the knowledge check on an article's flagged claims.
 *
 * @param {object} input
 * @param {Array} input.claims - See knowledgeStatements().
 * @param {string} [input.articleTitle]
 * @param {string} [input.opening]
 * @param {object} deps - runUncitedCheck()'s deps (callModel, systemPrompt,
 *   chunkSize, retry, pause, shouldAbort, onChunk, onChunkError). maxFindings
 *   is not taken: every doubted claim is kept, since each one is a finding
 *   promoted, not an extra row.
 *
 * Returns `{ results, calls, usage, promptVersion }`. `results` is a Map from
 * each claim's key to
 * `{ outcome, confidence, comment, excerpt, excerptStatus, error }`:
 * DOUBTED with the model's confidence, comment and excerpt; NOT_DOUBTED; or
 * ERROR with the error code of the call that left it unchecked. A claim the
 * run never reached (stopped early) has no entry.
 */
async function runKnowledgeCheck({ claims, articleTitle, opening } = {}, deps = {}) {
    const { uncited, keysByIndex } = knowledgeStatements(claims, { opening });
    const run = await runUncitedCheck({ uncited, articleTitle }, { ...deps, maxFindings: Infinity });

    const byIndex = new Map();
    for (const s of uncited.sentences) byIndex.set(s.index, null);
    const answered = new Set();
    for (const f of run.findings) {
        answered.add(f.index);
        byIndex.set(f.index, {
            outcome: KNOWLEDGE_OUTCOMES.DOUBTED,
            confidence: f.confidence,
            comment: f.comments || null,
            excerpt: f.excerpt || null,
            excerptStatus: f.excerptStatus ?? null,
            error: null,
        });
    }
    const failed = new Map(run.unchecked.map(u => [u.index, u.error]));
    for (const [index, error] of failed) {
        byIndex.set(index, {
            outcome: KNOWLEDGE_OUTCOMES.ERROR, confidence: null, comment: null, excerpt: null, excerptStatus: null, error,
        });
    }
    // Every sentence of a call that answered and didn't report it. A run cut
    // short leaves the rest unreached: neither answered nor failed. runUncitedCheck()
    // checks in order, so the first `checked + unchecked` sentences were reached.
    const reached = run.checked + run.unchecked.length;
    uncited.sentences.slice(0, reached).forEach(s => {
        if (!byIndex.get(s.index)) {
            byIndex.set(s.index, {
                outcome: KNOWLEDGE_OUTCOMES.NOT_DOUBTED, confidence: null, comment: null, excerpt: null, excerptStatus: null, error: null,
            });
        }
    });

    const results = new Map();
    for (const [index, result] of byIndex) {
        if (!result) continue;
        for (const key of keysByIndex[index]) results.set(key, result);
    }
    return { results, calls: run.calls, usage: run.usage, promptVersion: run.promptVersion };
}

// Whether a knowledge-check result promotes its finding.
function isKnowledgeDoubted(result) {
    return result?.outcome === KNOWLEDGE_OUTCOMES.DOUBTED;
}

// --- core/saved-reports.js ---
// Saved Verify All reports: the pure part. A finished (or interrupted) report
// is kept in the browser as the two texts Copy report produces, so leaving the
// page doesn't lose it (docs/design-plans/2026-12-11-saved-reports.md, phase 1).
// Here: the record's shape, its status, which records a finished run replaces,
// and which ones retention clears out. No storage calls: core/report-store.js
// is the IndexedDB side, and main.js wires the two together.
//
// Rules to keep:
// - A record is the run's exported texts plus what the list line needs. Never
//   source text, never the rows as data (that is phase 2, with its own schema).
// - A record whose run is still going (its Web Lock is held, or, without the
//   Locks API, it was written to recently) is never replaced or evicted.
// - A record from a newer schema is never shown, replaced or evicted: a newer
//   tab wrote it, and an older tab must not destroy it.

const SAVED_REPORT_SCHEMA_VERSION = 1;

const SAVED_REPORT_STATUSES = Object.freeze({
    RUNNING: 'running',
    COMPLETE: 'complete',
    STOPPED: 'stopped',
    INTERRUPTED: 'interrupted',
});

const SAVED_REPORT_DAY_MS = 24 * 60 * 60 * 1000;

const SAVED_REPORT_LIMITS = Object.freeze({
    revisionsPerArticle: 5,
    reportsPerWiki: 50,
    maxAgeMs: 90 * SAVED_REPORT_DAY_MS,
    maxBytes: 20 * 1024 * 1024,
});

// Without the Web Locks API, a running record not written to for this long
// belongs to a run that is gone. Longer than the longest retry back-off.
const STALE_RUN_MS = 10 * 60 * 1000;

// The name of the Web Lock a run holds while it goes.
function savedRunLockName(runId) {
    return `sv-report-run-${runId}`;
}

// The record for one run. `counts` is { done, total, flagged }: citations
// checked, citations the run set out to check, and claims flagged (partially
// or not supported). `bytes` is an estimate (UTF-16 code units), enough to
// keep the store under its size cap.
function buildSavedReport({
    runId, userId = null, wiki = '', pageId, title = '', revisionId = null,
    startedAt, updatedAt, status = SAVED_REPORT_STATUSES.RUNNING,
    counts = { done: 0, total: 0, flagged: 0 }, uiLang = 'en',
    wikitext = '', plainText = '',
}) {
    const record = {
        runId: String(runId),
        schemaVersion: SAVED_REPORT_SCHEMA_VERSION,
        userId: userId == null ? null : Number(userId),
        wiki: String(wiki || ''),
        pageId: Number(pageId),
        title: String(title || ''),
        revisionId: revisionId == null ? null : Number(revisionId),
        startedAt: Number(startedAt),
        updatedAt: Number(updatedAt ?? startedAt),
        status,
        counts: {
            done: Number(counts.done) || 0,
            total: Number(counts.total) || 0,
            flagged: Number(counts.flagged) || 0,
        },
        uiLang: String(uiLang || 'en'),
        wikitext: String(wikitext || ''),
        plainText: String(plainText || ''),
        bytes: 0,
    };
    record.bytes = JSON.stringify(record).length * 2;
    return record;
}

// A record this code can show: the right shape and not from a newer schema.
function isReadableSavedReport(record) {
    return Boolean(record)
        && Number.isInteger(record.schemaVersion)
        && record.schemaVersion >= 1
        && record.schemaVersion <= SAVED_REPORT_SCHEMA_VERSION
        && typeof record.runId === 'string'
        && typeof record.wikitext === 'string'
        && typeof record.plainText === 'string';
}

function isNewerSavedReportSchema(record) {
    return Boolean(record) && Number.isInteger(record.schemaVersion) && record.schemaVersion > SAVED_REPORT_SCHEMA_VERSION;
}

// Whether the record's run is still going. `aliveRunIds` is the set of run
// ids whose lock is held, or null when that can't be known (no Locks API):
// then a recent write is taken as a sign of life.
function isRunAlive(record, { aliveRunIds = null, now = Date.now() } = {}) {
    if (!record || record.status !== SAVED_REPORT_STATUSES.RUNNING) return false;
    if (aliveRunIds) return aliveRunIds.has(record.runId);
    return now - Number(record.updatedAt || 0) <= STALE_RUN_MS;
}

// The status to show: a running record whose run is gone was interrupted.
function deriveSavedStatus(record, options = {}) {
    if (record.status !== SAVED_REPORT_STATUSES.RUNNING) return record.status;
    return isRunAlive(record, options) ? SAVED_REPORT_STATUSES.RUNNING : SAVED_REPORT_STATUSES.INTERRUPTED;
}

// This article's reports for this account, newest first.
function savedReportsForPage(records, { pageId, userId = null }) {
    const user = userId == null ? null : Number(userId);
    return (records || [])
        .filter(r => isReadableSavedReport(r) && r.pageId === Number(pageId) && (r.userId ?? null) === user)
        .sort((a, b) => b.updatedAt - a.updatedAt || b.startedAt - a.startedAt);
}

// The run ids a finished run replaces: earlier reports of the same revision
// of the same article, for the same account, whose run is not going. Only a
// complete or stopped run replaces anything; an interrupted one never does.
function savedReportsToReplace(records, finished, options = {}) {
    if (!finished) return [];
    if (finished.status !== SAVED_REPORT_STATUSES.COMPLETE && finished.status !== SAVED_REPORT_STATUSES.STOPPED) return [];
    return (records || [])
        .filter(r => isReadableSavedReport(r)
            && r.runId !== finished.runId
            && r.pageId === finished.pageId
            && r.revisionId === finished.revisionId
            && (r.userId ?? null) === (finished.userId ?? null)
            && r.startedAt <= finished.startedAt
            && !isRunAlive(r, options))
        .map(r => r.runId);
}

// The run ids retention clears out, oldest first: anything past the age
// limit; per article and account, reports of all but the newest few
// revisions; then, store-wide, anything past the count and the size caps.
// A running record and a newer-schema record are never chosen, though both
// count toward the caps.
function selectSavedReportsForEviction(records, { now = Date.now(), limits = SAVED_REPORT_LIMITS, aliveRunIds = null } = {}) {
    const evict = new Set();
    const protectedIds = new Set();
    for (const r of records || []) {
        if (!r) continue;
        if (isNewerSavedReportSchema(r) || isRunAlive(r, { aliveRunIds, now })) protectedIds.add(r.runId);
    }
    const candidates = (records || []).filter(r => r && !protectedIds.has(r.runId));

    for (const r of candidates) {
        if (!isReadableSavedReport(r) || now - Number(r.updatedAt || 0) > limits.maxAgeMs) evict.add(r.runId);
    }

    // Per article and account: keep the newest `revisionsPerArticle` revisions.
    const byArticle = new Map();
    for (const r of candidates) {
        if (evict.has(r.runId)) continue;
        const key = `${r.userId ?? ''}|${r.pageId}`;
        if (!byArticle.has(key)) byArticle.set(key, []);
        byArticle.get(key).push(r);
    }
    for (const list of byArticle.values()) {
        const newestByRevision = new Map();
        for (const r of list) {
            const rev = String(r.revisionId);
            newestByRevision.set(rev, Math.max(newestByRevision.get(rev) ?? 0, r.updatedAt));
        }
        const keep = new Set([...newestByRevision.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, limits.revisionsPerArticle)
            .map(([rev]) => rev));
        for (const r of list) if (!keep.has(String(r.revisionId))) evict.add(r.runId);
    }

    // Store-wide: count and size. What can't be evicted takes its room
    // first; the rest is kept newest first while it fits.
    let count = 0;
    let bytes = 0;
    for (const r of records || []) {
        if (!r || !protectedIds.has(r.runId)) continue;
        count += 1;
        bytes += Number(r.bytes) || 0;
    }
    const remaining = candidates
        .filter(r => !evict.has(r.runId))
        .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
    for (const r of remaining) {
        const size = Number(r.bytes) || 0;
        if (count + 1 > limits.reportsPerWiki || bytes + size > limits.maxBytes) {
            evict.add(r.runId);
            continue;
        }
        count += 1;
        bytes += size;
    }
    return [...evict];
}

// --- core/report-store.js ---
// Saved Verify All reports: the IndexedDB side (see core/saved-reports.js for
// the records themselves, and docs/design-plans/2026-12-11-saved-reports.md).
//
// Every method resolves and none throws. Storage can be missing or refused
// (a private window, blocked site data, a full disk, another tab upgrading
// the database), and a failure here must cost the saved copy, never the live
// report. `indexedDB` is injected so the tests can pass fake-indexeddb, and
// so a page without it gets a store that saves nothing.
//
// Two object stores: `reports` (keyed by runId, indexed by pageId) and `meta`,
// which holds, per account, when the reports were last cleared. A running tab
// reads that in the same transaction as each write, so a clear in one tab
// stops another tab's run from putting its report back a second later.

const REPORT_DB_NAME = 'sourceVerifierReports';
const REPORT_DB_VERSION = 1;
const REPORT_STORE_REPORTS = 'reports';
const REPORT_STORE_META = 'meta';

function reportClearedKey(userId) {
    return `cleared:${userId == null ? '' : userId}`;
}

function idbRequestResult(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function idbTransactionDone(tx) {
    return new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
    });
}

// Returns the store. With no usable `indexedDB` it is a store that keeps
// nothing: put() reports { ok: false }, the reads come back empty.
function openReportStore({ indexedDB: idb = null, dbName = REPORT_DB_NAME } = {}) {
    let dbPromise = null;

    function open() {
        if (dbPromise) return dbPromise;
        dbPromise = new Promise((resolve) => {
            if (!idb || typeof idb.open !== 'function') return resolve(null);
            let request;
            try {
                request = idb.open(dbName, REPORT_DB_VERSION);
            } catch (e) {
                return resolve(null);
            }
            request.onupgradeneeded = () => {
                const db = request.result;
                if (!db.objectStoreNames.contains(REPORT_STORE_REPORTS)) {
                    const reports = db.createObjectStore(REPORT_STORE_REPORTS, { keyPath: 'runId' });
                    reports.createIndex('pageId', 'pageId', { unique: false });
                }
                if (!db.objectStoreNames.contains(REPORT_STORE_META)) db.createObjectStore(REPORT_STORE_META, { keyPath: 'key' });
            };
            request.onsuccess = () => {
                const db = request.result;
                // Another tab is upgrading the database: let it, and stop
                // saving here rather than block it.
                db.onversionchange = () => {
                    try { db.close(); } catch (e) {}
                    dbPromise = Promise.resolve(null);
                };
                resolve(db);
            };
            request.onerror = () => resolve(null);
            request.onblocked = () => resolve(null);
        });
        return dbPromise;
    }

    // Runs `fn(tx)` in one transaction; resolves to its value, or to
    // `fallback` when storage is missing or anything fails.
    async function run(storeNames, mode, fn, fallback) {
        try {
            const db = await open();
            if (!db) return typeof fallback === 'function' ? fallback(null) : fallback;
            const tx = db.transaction(storeNames, mode);
            const done = idbTransactionDone(tx);
            const value = await fn(tx);
            await done;
            return value;
        } catch (e) {
            return typeof fallback === 'function' ? fallback(e) : fallback;
        }
    }

    return {
        async available() {
            return Boolean(await open());
        },

        // Writes the record unless this account's reports were cleared after
        // its run started; then the record is deleted instead. Resolves to
        // { ok: true }, { ok: false, cleared: true } or { ok: false, error }
        // (error.name 'QuotaExceededError' when the disk or quota is full).
        put(record) {
            return run([REPORT_STORE_REPORTS, REPORT_STORE_META], 'readwrite', async (tx) => {
                const meta = await idbRequestResult(tx.objectStore(REPORT_STORE_META).get(reportClearedKey(record.userId)));
                if (meta && Number(meta.at) >= Number(record.startedAt)) {
                    tx.objectStore(REPORT_STORE_REPORTS).delete(record.runId);
                    return { ok: false, cleared: true };
                }
                tx.objectStore(REPORT_STORE_REPORTS).put(record);
                return { ok: true };
            }, (error) => ({ ok: false, error: error || null }));
        },

        get(runId) {
            return run([REPORT_STORE_REPORTS], 'readonly', (tx) => idbRequestResult(tx.objectStore(REPORT_STORE_REPORTS).get(runId)), null);
        },

        list() {
            return run([REPORT_STORE_REPORTS], 'readonly', (tx) => idbRequestResult(tx.objectStore(REPORT_STORE_REPORTS).getAll()), [])
                .then(rows => rows || []);
        },

        listForPage(pageId) {
            return run([REPORT_STORE_REPORTS], 'readonly', (tx) => idbRequestResult(tx.objectStore(REPORT_STORE_REPORTS).index('pageId').getAll(Number(pageId))), [])
                .then(rows => rows || []);
        },

        // Resolves to true when every id was deleted.
        delete(runIds) {
            const ids = (runIds || []).filter(id => id != null);
            if (!ids.length) return Promise.resolve(true);
            return run([REPORT_STORE_REPORTS], 'readwrite', (tx) => {
                const store = tx.objectStore(REPORT_STORE_REPORTS);
                for (const id of ids) store.delete(id);
                return true;
            }, false);
        },

        // Deletes every report of this account, and records when, so a run
        // still going in another tab doesn't write its report back.
        // Resolves to the number deleted, or -1 on failure.
        clear(userId, now = Date.now()) {
            const user = userId == null ? null : Number(userId);
            return run([REPORT_STORE_REPORTS, REPORT_STORE_META], 'readwrite', async (tx) => {
                const store = tx.objectStore(REPORT_STORE_REPORTS);
                const rows = (await idbRequestResult(store.getAll())) || [];
                let deleted = 0;
                for (const r of rows) {
                    if ((r.userId ?? null) !== user) continue;
                    store.delete(r.runId);
                    deleted += 1;
                }
                tx.objectStore(REPORT_STORE_META).put({ key: reportClearedKey(user), at: now });
                return deleted;
            }, -1);
        },

        // When this account's reports were last cleared (0 if never).
        clearedAt(userId) {
            const user = userId == null ? null : Number(userId);
            return run([REPORT_STORE_META], 'readonly', (tx) => idbRequestResult(tx.objectStore(REPORT_STORE_META).get(reportClearedKey(user))), null)
                .then(meta => Number(meta?.at) || 0);
        },
    };
}
// </core-injected>

// Cap for manually-pasted source text. Unlike fetched sources — which the
// Cloudflare Worker proxy truncates server-side before they reach us — a manual
// paste goes straight into the request body, so an oversized paste hits the
// proxy's request-body limit (HTTP 413 "Request body too large"). We trim here
// to stay comfortably under that limit (currently ~100 KB): budget = 100 KB
// minus the ~6.5 KB system prompt, the claim/user-prompt boilerplate, and
// JSON-escaping + UTF-8 overhead on the source itself. 80 000 chars leaves room.
//
// Deliberately *below* the </core-injected> marker: it has no counterpart in
// core/, so while it sat inside the injected region the next `npm run build`
// silently deleted it, taking loadManualSourceText() with it.
const MAX_MANUAL_SOURCE_CHARS = 80000;

// Experimental: opt-in override that routes HuggingFace LLM calls through the
// tf-llm-router Toolforge tool
// (https://github.com/alex-o-748/tf-llm-router) instead of the Cloudflare
// Worker CORS proxy. Off by default for everyone; flip it on for yourself by
// running `localStorage.setItem('source_verifier_toolforge_llm_router', 'true')`
// in the browser console. Lift Wing is always routed through tf-llm-router by
// core/providers.js. This only overrides the `workerBase` passed to
// callHuggingFaceAPI — source fetching,
// /log, and /feedback keep using the Worker, since tf-llm-router doesn't
// implement those routes.
const TOOLFORGE_LLM_ROUTER_BASE = 'https://llm-router.toolforge.org';
function useToolforgeLlmRouter() {
    try {
        return localStorage.getItem('source_verifier_toolforge_llm_router') === 'true';
    } catch {
        return false;
    }
}

// Experimental: opt-in override that routes source fetching through the
// tf-source-fetcher Toolforge tool
// (https://github.com/alex-o-748/tf-source-fetcher) instead of the Cloudflare
// Worker CORS proxy. Off by default for everyone. The WMCS clearance this
// used to wait on landed 2026-09-13, so the remaining reason is capacity, not
// policy: pointing every userscript user's source fetches at the Toolforge
// tool is a load decision nobody has made or measured yet. Flip it on for
// yourself by running
// `localStorage.setItem('source_verifier_toolforge_source_fetcher', 'true')`
// in the browser console. Only overrides the `workerBase` passed to
// fetchSourceContent (core/worker.js) — /log and /feedback keep using the
// Worker, since tf-source-fetcher doesn't implement those routes.
const TOOLFORGE_SOURCE_FETCHER_BASE = 'https://source-fetcher.toolforge.org';
function useToolforgeSourceFetcher() {
    try {
        return localStorage.getItem('source_verifier_toolforge_source_fetcher') === 'true';
    } catch {
        return false;
    }
}

    class WikipediaSourceVerifier {
        constructor() {
            // UI language: a key of MESSAGES on wikis in that language,
            // 'en' everywhere else.
            this.lang = detectUiLang();
            // Raw wiki content-language code (e.g. 'de', 'ja'), used only to
            // steer the LLM's comment language — see detectArticleLangCode().
            this.articleLangCode = detectArticleLangCode();
            // Text direction of the sidebar (from the UI language) and the
            // screen edge it docks to (from the page) — see RTL_LANGS and
            // detectDockSide().
            this.uiDir = RTL_LANGS.has(this.lang) ? 'rtl' : 'ltr';
            this.dockSide = detectDockSide();

            // The provider table lives in core/models.js (injected above) so
            // the userscript, the CLI, and the standalone web tool all name the
            // same models. Bump a model there, not here.
            this.providers = PROVIDERS;
            
            // Migrate legacy provider selections ('apertus', 'publicai') to
            // the current default (DEFAULT_PROVIDER, from core/models.js).
            let storedProvider = localStorage.getItem('source_verifier_provider');
            if (storedProvider === 'apertus' || storedProvider === 'publicai') {
                storedProvider = DEFAULT_PROVIDER;
                localStorage.setItem('source_verifier_provider', DEFAULT_PROVIDER);
            }
            // Older installs persisted HuggingFace even though it was the
            // previous default. Migrate them once; don't override a user's
            // explicit HuggingFace selection on subsequent visits.
            const liftwingMigrationKey = 'source_verifier_liftwing_default_v1';
            if (localStorage.getItem(liftwingMigrationKey) !== 'true') {
                if (storedProvider === 'huggingface') {
                    storedProvider = DEFAULT_PROVIDER;
                    localStorage.setItem('source_verifier_provider', storedProvider);
                }
                localStorage.setItem(liftwingMigrationKey, 'true');
            }
            // 'liftwing-qwen38' was folded into 'liftwing' when it moved to
            // Qwen3.8, so keep that selection on the same model.
            if (storedProvider === 'liftwing-qwen38') {
                storedProvider = 'liftwing';
                localStorage.setItem('source_verifier_provider', storedProvider);
            }
            this.currentProvider = storedProvider || DEFAULT_PROVIDER;
            // 'paragraph' (default) is the full "between citations" span, which
            // can include multiple sentences — same scope the batch pipeline
            // used before it moved to 'sentence' by default (see CLAUDE.md).
            // Exposed here for the same reason: a multi-sentence claim can flag
            // NOT SUPPORTED because only its first sentence lacks a citation,
            // and 'sentence' narrows to just the sentence next to the ref.
            const storedClaimScope = localStorage.getItem('verifier_claim_scope');
            this.claimScope = storedClaimScope === 'sentence' ? 'sentence' : 'paragraph';
            // Severity ranking (core/severity.js): one more model call per
            // flagged citation, so off until the editor turns it on.
            this.severityEnabled = localStorage.getItem('verifier_severity') === 'on';
            // Lead check (core/lead-check.js): Verify All checks every lead
            // sentence against the article body, and sets aside a lead
            // citation's partial or omission verdict. A few calls per
            // article rather than one per citation, so on unless turned off.
            this.leadCheckEnabled = localStorage.getItem('verifier_lead_check') !== 'off';
            // Uncited-text check (core/uncited-check.js): Verify All also
            // checks the body sentences no citation covers against the
            // model's general knowledge. Off until the editor turns it on:
            // the evidence is the model's memory, not a source, and it is
            // unvalidated. Its model follows the sidebar's provider:
            // uncitedModel().
            this.uncitedCheckEnabled = localStorage.getItem('verifier_uncited_check') === 'on';
            // Knowledge check (core/knowledge-check.js): Verify All also asks
            // the uncited check's model whether it doubts each flagged
            // citation's claim, without the source. A doubted one gets a small
            // "?" and sorts first within its severity tier; nothing else
            // changes. Off until
            // the editor turns it on: about one call per article with a
            // flagged citation, and unvalidated.
            this.knowledgeCheckEnabled = localStorage.getItem('verifier_knowledge_check') === 'on';
            this.sidebarWidth = localStorage.getItem('verifier_sidebar_width') || '400px';
            this.isVisible = localStorage.getItem('verifier_sidebar_visible') === 'true';
            this.buttons = {};
            this.activeClaim = null;
            this.activeSource = null;
            this.activeSourceTruncated = false;
            this.activeSourceUrl = null;
            // The clicked citation's footnote text, for the prompt (see
            // core/prompts.js's generateUserPrompt()).
            this.activeCitationText = null;
            this.activeCitationNumber = null;
            this.activeRefElement = null;
            // Id of the check currently shown in the sidebar; feedback on that
            // result is keyed on it. Null until a verdict parses successfully.
            this.activeCheckId = null;
            this.currentFetchId = 0;
            this.currentVerifyId = 0;

            this.sourceTextInput = null;
            this.sourceInputForOverride = false;
            this._pdfJsLoading = null;

            // View state. settingsOpen and reportMode are mutually exclusive
            // views; hasResult tracks whether there is a verdict worth showing.
            this.settingsOpen = false;
            this.hasResult = false;

            // Article report state
            this.reportMode = false;
            this.reportCancelled = false;
            this.reportRunning = false;
            // The beforeunload listener while a Verify All run is going, or null.
            this.leaveGuard = null;
            this.reportResults = [];
            this.reportGroupResults = new Map();
            this.sourceCache = new Map();
            this.reportTokenUsage = { input: 0, output: 0 };
            this.hasReport = false;
            this.reportRevisionId = null;
            this.reportFilters = this.loadReportFilters();
            // Severity state for the current report. reportSeverity snapshots
            // the setting at run start, so flipping it mid-run can't rank half
            // a report. severityInputs holds, per verdict, the exact source
            // text and article context the severity pass needs; reportCardEls
            // maps a result to the element its card content lives in.
            this.reportSeverity = false;
            // Whether the current report runs the knowledge check, snapshotted
            // at run start like reportSeverity.
            this.reportKnowledge = false;
            this.severityInputs = new Map();
            this.reportCardEls = new Map();
            this.reportDocOrder = 0;
            this.reportSort = this.loadReportSort();
            // Lead check state for the current report (see verifyAllCitations),
            // and how the last run ended: where it was stopped, if it was,
            // and how long it took.
            this.reportLead = null;
            this.reportLeadOnly = false;
            this.reportUncitedOnly = false;
            this.reportUncited = null;
            this.reportStopped = null;
            this.reportDurationMs = 0;
            // Saved reports (core/saved-reports.js, core/report-store.js):
            // each Verify All run's two exported texts are kept in this
            // browser as it goes, so leaving the page doesn't lose them, and
            // the main view lists them under "Previous reports". savedRun is
            // the current run's saving state; savedReportList what the list
            // shows.
            this.reportStore = openReportStore({ indexedDB: this.browserIndexedDB() });
            this.savedRun = null;
            this.savedReportList = [];

            this.init();
        }
        
        init() {
            if (mw.config.get('wgAction') !== 'view') return;

            this.loadOOUI().then(() => {
                this.createUI();
                this.attachEventListeners();
                this.attachReferenceClickHandlers();
                this.adjustMainContent();
            });
        }
        
        async loadOOUI() {
            await mw.loader.using(['oojs-ui-core', 'oojs-ui-widgets', 'oojs-ui-windows', 'oojs-ui.styles.icons-interactions']);
        }
        
        getCurrentApiKey() {
            return this.apiKeyFor(this.currentProvider);
        }
        
        setCurrentApiKey(key) {
            const provider = this.providers[this.currentProvider];
            if (provider.storageKey) {
                localStorage.setItem(provider.storageKey, key);
            }
        }
        
        removeCurrentApiKey() {
            const provider = this.providers[this.currentProvider];
            if (provider.storageKey) {
                localStorage.removeItem(provider.storageKey);
            }
        }
        
        getCurrentColor() {
            return this.providers[this.currentProvider].color;
        }
        
        providerRequiresKey() {
            return this.providers[this.currentProvider].requiresKey;
        }
        
        // Translate an English source string to the active UI language.
        // Missing keys fall back to the English text. Supports
        // `{placeholder}` interpolation from an optional params object.
        // Numbers as the UI language writes them: Persian digits on
        // fa.wikipedia, "1,234" in English. Identifiers (revision ids,
        // versions, HTTP statuses) must be passed to t() as strings.
        formatNumber(n) {
            return new Intl.NumberFormat(this.lang).format(n);
        }

        t(en, params) {
            const table = MESSAGES[this.lang];
            let s = (table && table[en] != null) ? table[en] : en;
            if (params) {
                for (const key of Object.keys(params)) {
                    const value = params[key];
                    const text = typeof value === 'number' ? this.formatNumber(value) : String(value);
                    s = s.split('{' + key + '}').join(text);
                }
            }
            return s;
        }

        createUI() {
            const sidebar = document.createElement('div');
            sidebar.id = 'source-verifier-sidebar';
            // Set explicitly rather than inherited: on an RTL wiki the page is
            // RTL even when the UI fell back to English, and vice versa.
            sidebar.dir = this.uiDir;
            sidebar.lang = this.lang;

            this.createOOUIButtons();
            
            // Section order is the reading order of a finished check: the verdict
            // and its explanation first, then the claim and source that produced
            // it, then the controls. renderUiState() decides which of these are
            // on screen; nothing here is unconditionally visible except the
            // header and status strip.
            sidebar.innerHTML = `
                <div id="verifier-sidebar-header">
                    ${this.logoMarkSvg()}
                    <h3><a href="https://en.wikipedia.org/wiki/User:Alaexis/AI_Source_Verification" target="_blank" id="verifier-title-link">${this.t('Source Verifier')}</a></h3>
                    <div id="verifier-sidebar-controls">
                        <div id="verifier-settings-btn-container"></div>
                        <div id="verifier-close-btn-container"></div>
                    </div>
                </div>
                <div id="verifier-status-strip">
                    <span id="verifier-status-dot"></span>
                    <span id="verifier-status-text"></span>
                    <a href="#" id="verifier-status-settings">${this.t('Settings')}</a>
                </div>
                <div id="verifier-sidebar-content">
                    <div id="verifier-settings-view" style="display:none;">
                        <h4>${this.t('Settings')}</h4>
                        <div id="verifier-provider-container"></div>
                        <div id="verifier-provider-info"></div>
                        <div id="verifier-key-buttons"></div>
                        <div id="verifier-claim-scope-label">${this.t('Claim scope')}</div>
                        <div id="verifier-claim-scope-container"></div>
                        <div id="verifier-claim-scope-note">${this.t('"Last sentence only" avoids flagging a multi-sentence claim as unsupported just because an earlier sentence lacks a citation.')}</div>
                        <div id="verifier-severity-container"></div>
                        <div id="verifier-severity-note">${this.t('Runs one more check on each flagged citation to tell a contradicted key fact from a missing minor detail. Costs one extra model call per flagged citation.')}</div>
                        <div id="verifier-lead-check-container"></div>
                        <div id="verifier-lead-check-note">${this.t('Verify All also checks each sentence of the lead against the rest of the article, since a lead statement may be sourced in the body instead. A lead citation found to support only part of its claim is then set aside rather than counted as a problem. A few extra model calls per article.')}</div>
                        <div id="verifier-uncited-check-container"></div>
                        <div id="verifier-uncited-check-note">${this.t('Verify All also checks the sentences that have no citation against the model\'s general knowledge, and lists up to three that look wrong, so a source can be found for them. The model can be wrong about a correct sentence, so this is a prompt to look, not a finding. A few extra model calls per article.')} ${this.t('With a free provider this check runs on {model}; with a provider that uses an API key of its own, on that provider\'s model.', { model: uncitedModelFor(UNCITED_FREE_PROVIDER).name })} <a href="#" id="verifier-uncited-only-link">${this.t('Run only this check on this article')}</a></div>
                        <div id="verifier-knowledge-check-container"></div>
                        <div id="verifier-knowledge-check-note">${this.t('Verify All also asks the model, without showing it the source, whether it has a reason to believe each flagged claim is wrong. Those it doubts get a small "?", with its reason in the details, and come first among equally serious problems under "Most serious first". The others are left as they are: not being doubted does not make a claim true. A few extra model calls per article.')}</div>
                        <div id="verifier-accuracy-note"></div>
                        <div id="verifier-privacy-note">${this.t('Results are logged for research. Your username is not recorded.')}</div>
                        <div id="verifier-version-note">${this.t('Version {version}', { version: SCRIPT_VERSION })} · <a href="${CHANGELOG_URL}" target="_blank" rel="noopener">${this.t('Changes and older versions')}</a></div>
                        <div id="verifier-settings-done-container"></div>
                    </div>
                    <div id="verifier-main-view">
                        <div id="verifier-idle-view">
                            <div id="verifier-idle-glyph">[1]</div>
                            <p id="verifier-idle-text">${this.t('Click any citation number in the article to check whether its source actually supports the claim.')}</p>
                        </div>
                        <div id="verifier-results">
                            <div id="verifier-verdict-attrib">${this.t('AI assessment')}</div>
                            <div id="verifier-verdict"></div>
                            <div id="verifier-quote"></div>
                            <div id="verifier-comments"></div>
                            <div id="verifier-severity"></div>
                            <div id="verifier-lead-note"></div>
                            <div id="verifier-verdict-next"></div>
                            <div id="verifier-action-container"></div>
                        </div>
                        <div id="verifier-claim-section">
                            <h4>${this.t('Selected Claim')}</h4>
                            <div id="verifier-claim-text">${this.t('Click on a reference number [1] next to a claim to verify it against its source.')}</div>
                            <div id="verifier-claim-group-indicator" style="display: none;"></div>
                        </div>
                        <div id="verifier-source-section">
                            <h4>${this.t('Source Content')}</h4>
                            <div id="verifier-source-text">${this.t('No source loaded yet.')}</div>
                            <div id="verifier-source-override-container" style="display: none; margin-top: 8px;"></div>
                            <div id="verifier-source-input-container" style="display: none; margin-top: 10px;">
                                <div id="verifier-source-pdf-row">
                                    <label id="verifier-source-pdf-label" for="verifier-source-pdf-input" role="button" tabindex="0">📄 ${this.t('Upload PDF')}</label>
                                    <input type="file" id="verifier-source-pdf-input" accept=".pdf,application/pdf">
                                    <span id="verifier-source-pdf-hint">${this.t('or paste the text below')}</span>
                                </div>
                                <div id="verifier-source-textarea-container"></div>
                                <div id="verifier-source-buttons" style="margin-top: 8px; display: flex; gap: 8px;">
                                    <div id="verifier-load-text-btn-container" style="flex: 1;"></div>
                                    <div id="verifier-cancel-text-btn-container" style="flex: 1;"></div>
                                </div>
                            </div>
                        </div>
                        <div id="verifier-controls">
                            <div id="verifier-buttons-container"></div>
                            <div id="verifier-saved-reports"></div>
                        </div>
                        <div id="verifier-report-view" style="display:none;">
                            <div id="verifier-report-bar">
                                <button type="button" id="verifier-report-back" class="sv-btn sv-btn-quiet"><span class="sv-chevron"></span>${this.t('Back')}</button>
                                <span id="verifier-report-phase"></span>
                                <button type="button" id="verifier-report-stop" class="sv-btn">${this.t('Stop')}</button>
                                <details id="verifier-report-copy" class="sv-menu">
                                    <summary class="sv-btn">${this.t('Copy report')}<span class="sv-chevron"></span></summary>
                                    <div class="sv-menu-list">
                                        <button type="button" data-format="wikitext">${this.t('Wikitext')}</button>
                                        <button type="button" data-format="plaintext">${this.t('Plain text')}</button>
                                    </div>
                                </details>
                            </div>
                            <div id="verifier-report-progress"><div class="verifier-progress-fill"></div></div>
                            <div id="verifier-report-lead"></div>
                            <div id="verifier-report-uncited"></div>
                            <details id="verifier-report-citations" class="sv-section" open>
                                <summary><span class="sv-chevron"></span><span class="sv-section-title">${this.t('Citations')}</span><span class="sv-section-status"></span></summary>
                                <div class="sv-section-body">
                                    <div id="verifier-report-summary"></div>
                                    <div id="verifier-report-results"></div>
                                    <div id="verifier-report-hidden-note"></div>
                                </div>
                            </details>
                            <div id="verifier-report-meta"></div>
                        </div>
                    </div>
                </div>
                <div id="verifier-resize-handle"></div>
            `;
            
            this.createVerifierTab();
            this.createStyles();
            document.body.append(sidebar);
            
            this.appendOOUIButtons();
            
            if (!this.isVisible) {
                this.hideSidebar();
            }
            
            this.makeResizable();
            this.renderUiState();
            this.renderSavedReports();
        }

        // The logo mark from assets/logo/sv_logo.svg, wordmark omitted (the
        // header already says "Source Verifier"). Inlined because a userscript
        // can't reference a repository file.
        //
        // This is the reversed variant: the header is always the accent purple,
        // and the V is that same purple, so it is knocked out to white and the
        // bar shows through it. The teal S and amber glass sit on the purple
        // unaided at 3.7:1 and 4.0:1, clear of the 3:1 floor for non-text marks.
        // Without the knockout the V is invisible, which is what the white
        // backing plate used to paper over.
        logoMarkSvg() {
            return `<svg id="verifier-logo" viewBox="2 0 65 50" aria-hidden="true" focusable="false">
                <path d="M 38,47 L 38,32 L 24,3 L 13,3 Z" fill="#ffffff"/>
                <path d="M 63,3 L 52,3 L 38,32 L 38,47 Z" fill="#ffffff"/>
                <path d="M 25.456,6.351 A 13,13 0 1 0 25.456,27.649 L 21.728,22.324 A 6.5,6.5 0 1 1 21.728,11.676 Z" fill="#1abea0"/>
                <path d="M 17.544,43.649 A 13,13 0 1 0 17.544,22.351 L 21.272,27.676 A 6.5,6.5 0 1 1 21.272,38.324 Z" fill="#1abea0"/>
                <path d="M 63.479,10.678 A 6.5,6.5 0 1 0 53.176,10.228 L 56.862,7.647 A 2,2 0 1 1 60.032,7.786 Z" fill="#e6a23c"/>
                <path d="M 53.5,17 L 58,17 L 63.5,9.5 L 59,9.5 Z" fill="#e6a23c"/>
                <path d="M 52,20 L 65,20 L 65,15.5 L 52,15.5 Z" fill="#e6a23c"/>
            </svg>`;
        }

        // Single source of truth for what is on screen. Four mutually exclusive
        // views — settings, report, a finished check, and everything else —
        // rather than the previous approach of every section being present at
        // all times with placeholder text standing in for absent content.
        renderUiState() {
            const show = (id, visible, display = '') => {
                const el = document.getElementById(id);
                if (el) el.style.display = visible ? display : 'none';
            };

            const settings = this.settingsOpen;
            const report = !settings && this.reportMode;
            const main = !settings && !report;
            const hasClaim = !!this.activeClaim;

            show('verifier-settings-view', settings);
            show('verifier-main-view', !settings);
            show('verifier-report-view', report, 'block');

            // Idle is the only state with no claim to talk about, so the claim
            // and source sections stay out of the way entirely.
            show('verifier-idle-view', main && !hasClaim);
            show('verifier-claim-section', main && hasClaim);
            show('verifier-source-section', main && hasClaim);
            show('verifier-results', main && this.hasResult);
            // The report view is the report alone. Its own bar stops a run,
            // copies the report and leads back here, where the run buttons are.
            show('verifier-controls', main);

            this.updateStatusStrip();
        }

        openSettings() {
            this.settingsOpen = true;
            this.renderUiState();
        }

        closeSettings() {
            this.settingsOpen = false;
            this.renderUiState();
        }

        // The status strip answers "can I use this right now?" without naming a
        // model. The model identity lives in settings and in the generated
        // wikitext, where it is an attribution requirement.
        updateStatusStrip() {
            const dot = document.getElementById('verifier-status-dot');
            const text = document.getElementById('verifier-status-text');
            if (!dot || !text) return;

            const provider = this.providers[this.currentProvider];
            const hasKey = this.getCurrentApiKey();
            let ready = true;
            let message;

            if (provider.requiresKey && !hasKey) {
                ready = false;
                message = this.t('Add an API key in settings to start');
            } else if (this.reportRunning) {
                message = this.t('Checking citations…');
            } else if (hasKey && (provider.requiresKey || provider.optionalKey)) {
                message = this.t('Ready · using your API key');
            } else {
                message = this.t('Ready · free, no setup needed');
            }

            dot.className = ready ? 'ready' : 'blocked';
            text.textContent = message;
        }

        // One line telling the editor what to actually do about the verdict.
        // Deliberately phrased as a next step rather than a disclaimer, and
        // shown in place rather than buried in documentation nobody opens.
        nextStepFor(verdict) {
            switch (verdict) {
                case 'SUPPORTED':
                    return this.t('Spot-check the source yourself — this is a machine reading, not a fact.');
                case 'SOURCE UNAVAILABLE':
                    return this.t('The tool could not read this source. Try pasting the text or uploading a PDF.');
                case 'PARTIALLY SUPPORTED':
                case 'NOT SUPPORTED':
                    return this.t('Read the source before changing the article — this is a machine reading, not a fact.');
                default:
                    return '';
            }
        }

        // Design tokens.
        //
        // Every component rule in this file takes its colors from these custom
        // properties, so a theme is defined by remapping the token block rather
        // than by restating each rule under a theme selector. Wikipedia exposes
        // two independent dark-mode signals — an explicit night theme, and
        // "follow OS" plus a dark OS — and both simply redefine the same tokens.
        //
        // This replaces roughly 490 lines of hand-mirrored overrides. Adding a
        // component now means writing it once with var(--sv-*); dark mode
        // follows automatically, which is the bug class described in CLAUDE.md.
        //
        // Values here are deliberately identical to the pre-token stylesheet:
        // this is a refactor, and any palette change is a separate, reviewable
        // edit to one block.
        styleTokens(accent) {
            return {
                light: `
                    /* Solid brand purple. Always a background under white text,
                       so it must NOT lighten in dark mode. */
                    --sv-accent: ${accent};
                    /* The same purple used as a mark on the panel: headings,
                       stripes, progress fill. This one lightens in dark mode. */
                    --sv-accent-fg: ${accent};

                    /* Neutral ramp, darkest to faintest */
                    --sv-ink: #202122;
                    --sv-ink-2: #333;
                    --sv-ink-3: #555;
                    --sv-ink-4: #666;
                    --sv-ink-5: #888;
                    --sv-ink-hint: #888;
                    --sv-ink-chip: #333;
                    --sv-ink-chip-off: #333;
                    --sv-ink-subtle: #72777d;

                    /* Surfaces */
                    --sv-bg: #fff;
                    /* Hover wash for the header controls: a white veil over the
                       accent, so it is the same in both themes. */
                    --sv-header-hover: rgba(255,255,255,0.18);
                    --sv-bg-2: #f8f9fa;
                    --sv-bg-3: #fafafa;
                    --sv-bg-inset: #f6f8fb;
                    --sv-bg-hover: #f0f4ff;
                    --sv-bg-chip-hover: #eef2ff;
                    --sv-bg-chip-off: #f0f0f0;
                    --sv-track: #e0e0e0;

                    /* Borders */
                    --sv-border: #ddd;
                    --sv-border-2: #e0e4ea;
                    --sv-border-chip: #ccc;
                    --sv-border-chip-hover: #99a;

                    /* Verdict semantics */
                    --sv-ok-bg: #d4edda;
                    --sv-ok-fg: #155724;
                    --sv-ok-bd: #c3e6cb;
                    --sv-warn-bg: #fff3cd;
                    --sv-warn-fg: #856404;
                    --sv-warn-bd: #ffeeba;
                    --sv-err-bg: #f8d7da;
                    --sv-err-fg: #721c24;
                    --sv-err-bd: #f5c6cb;
                    --sv-na-bg: #e2e3e5;
                    --sv-na-fg: #383d41;
                    --sv-na-bd: #d6d8db;

                    /* Verdict stripes and summary segments (theme-independent) */
                    --sv-seg-supported: #28a745;
                    --sv-seg-partial: #ffc107;
                    --sv-seg-not-supported: #dc3545;
                    --sv-seg-unavailable: #6c757d;
                    --sv-seg-error: #adb5bd;
                    --sv-stripe-neutral: #ccc;

                    /* Failure box (distinct from the "not supported" verdict) */
                    --sv-error-fg: #d33;
                    --sv-error-bg: #fef2f2;
                    --sv-error-bd: #fecaca;

                    /* Free-provider notice */
                    --sv-free-bg: #e8f5e9;
                    --sv-free-fg: #2e7d32;

                    /* Plain controls (PDF upload label, textarea) */
                    --sv-ctl-bg: #f8f9fa;
                    --sv-ctl-bd: #a2a9b1;
                    --sv-ctl-bg-hover: #ffffff;
                    --sv-ctl-bd-hover: #72777d;

                    /* Quiet underlined link (manual source override) */
                    --sv-quiet-fg: #54595d;
                    --sv-quiet-deco: #a2a9b1;
                    --sv-quiet-fg-hover: #202122;
                    --sv-quiet-deco-hover: #54595d;

                    /* Article-body affordances */
                    --sv-ref-hover: #e6f3ff;

                    --sv-shadow: rgba(0,0,0,0.1);
                `,
                dark: `
                    /* A lighter tint of the accent purple: the light-mode value is
                       too dark to read against the night background. Only the
                       foreground variant changes -- --sv-accent stays the solid
                       purple because white text sits on it. Every provider shares
                       one accent, so this can be a constant; give it a per-provider
                       value if they diverge. */
                    --sv-accent-fg: #B48EDE;
                    --sv-ink: #e0e0e0;
                    --sv-ink-2: #d0d0d8;
                    --sv-ink-3: #b0b0c0;
                    --sv-ink-4: #b0b0c0;
                    --sv-ink-5: #a0a0b0;
                    --sv-ink-hint: #888;
                    --sv-ink-chip: #e0e0e0;
                    --sv-ink-chip-off: #8a8a9e;
                    --sv-ink-subtle: #a0a0a8;

                    --sv-bg: #1a1a2e;
                    --sv-header-hover: rgba(255,255,255,0.18);
                    --sv-bg-2: #2a2a3e;
                    --sv-bg-3: #2a2a3e;
                    --sv-bg-inset: #232336;
                    --sv-bg-hover: #3a3a5e;
                    --sv-bg-chip-hover: #3a3a5e;
                    --sv-bg-chip-off: #1f1f2e;
                    --sv-track: #3a3a4e;

                    --sv-border: #3a3a4e;
                    --sv-border-2: #3a3a4e;
                    --sv-border-chip: #3a3a4e;
                    --sv-border-chip-hover: #5a5a7e;

                    --sv-ok-bg: #1a3a1a;
                    --sv-ok-fg: #6ecf6e;
                    --sv-ok-bd: #2a5a2a;
                    --sv-warn-bg: #3a3a1a;
                    --sv-warn-fg: #e0c060;
                    --sv-warn-bd: #5a5a2a;
                    --sv-err-bg: #3a1a1a;
                    --sv-err-fg: #e06060;
                    --sv-err-bd: #5a2a2a;
                    --sv-na-bg: #2a2a2e;
                    --sv-na-fg: #a0a0a8;
                    --sv-na-bd: #3a3a3e;

                    --sv-error-fg: #ff8080;
                    --sv-error-bg: #3a1a1a;
                    --sv-error-bd: #5a2a2a;

                    --sv-free-bg: #1a2e1a;
                    --sv-free-fg: #6ecf6e;

                    --sv-ctl-bg: #2a2a3e;
                    --sv-ctl-bd: #3a3a4e;
                    --sv-ctl-bg-hover: #3a3a4e;
                    --sv-ctl-bd-hover: #54595d;

                    --sv-quiet-fg: #a0a8b3;
                    --sv-quiet-deco: #6a7280;
                    --sv-quiet-fg-hover: #e0e0e0;
                    --sv-quiet-deco-hover: #a0a8b3;

                    --sv-ref-hover: rgba(100, 149, 237, 0.15);

                    --sv-shadow: rgba(0,0,0,0.4);
                `
            };
        }

        // Dark-mode rules that a token swap can't express, emitted once per dark
        // signal. OOUI ships its own light-mode CSS with higher specificity than
        // our component rules, so those widgets need explicit overrides rather
        // than inherited tokens; icons are bitmap-tinted via filter.
        //
        // Everything else belongs in the token block above — add here only when
        // the property genuinely isn't a color we control.
        darkOnlyStyles(root, accent) {
            return `
                /* The header keeps its accent background in dark mode, so its
                   contents must stay white rather than pick up the dark theme's
                   ink — including OOUI labels, which carry their own color. */
                ${root} #verifier-sidebar-header * {
                    color: white !important;
                }
                ${root} #source-verifier-sidebar .oo-ui-dropdownWidget {
                    background: var(--sv-bg-2) !important;
                    border-color: var(--sv-border) !important;
                }
                ${root} #source-verifier-sidebar .oo-ui-dropdownWidget .oo-ui-labelElement-label {
                    color: var(--sv-ink) !important;
                }
                /* The settings checkbox's label (severity ranking). */
                ${root} #source-verifier-sidebar .oo-ui-fieldLayout .oo-ui-labelElement-label {
                    color: var(--sv-ink) !important;
                }
                /* Framed buttons only. A frameless button is deliberately
                   chrome-less — the header controls, the "paste source text"
                   link — so giving it a filled background turns it into a box
                   that wasn't asked for. */
                ${root} #source-verifier-sidebar .oo-ui-buttonElement-framed > .oo-ui-buttonElement-button {
                    background: var(--sv-bg-2) !important;
                    color: var(--sv-ink) !important;
                    border-color: var(--sv-border) !important;
                }
                ${root} #source-verifier-sidebar .oo-ui-buttonElement-button .oo-ui-labelElement-label {
                    color: var(--sv-ink) !important;
                }
                ${root} #source-verifier-sidebar .oo-ui-flaggedElement-primary.oo-ui-flaggedElement-progressive .oo-ui-buttonElement-button {
                    background: ${accent} !important;
                    color: white !important;
                    border-color: ${accent} !important;
                }
                /* Disabled-primary greys have no light-mode counterpart — light
                   mode keeps OOUI's own disabled styling — so they stay literal
                   rather than becoming tokens that only ever hold one value. */
                ${root} #source-verifier-sidebar .oo-ui-flaggedElement-primary.oo-ui-flaggedElement-progressive.oo-ui-widget-disabled .oo-ui-buttonElement-button {
                    background: #3a3a4e !important;
                    color: #888 !important;
                    border-color: #4a4a5e !important;
                    cursor: default !important;
                }
                ${root} #source-verifier-sidebar .oo-ui-flaggedElement-primary.oo-ui-flaggedElement-progressive .oo-ui-labelElement-label {
                    color: white !important;
                }
                ${root} #source-verifier-sidebar .oo-ui-flaggedElement-destructive .oo-ui-buttonElement-button {
                    color: var(--sv-err-fg) !important;
                }
                ${root} #source-verifier-sidebar .oo-ui-iconElement-icon,
                ${root} #source-verifier-sidebar .oo-ui-indicatorElement-indicator {
                    filter: invert(0.8);
                }
                ${root} #source-verifier-sidebar .oo-ui-menuSelectWidget {
                    background: var(--sv-bg-2) !important;
                    border-color: var(--sv-border) !important;
                }
                ${root} #source-verifier-sidebar .oo-ui-optionWidget {
                    color: var(--sv-ink) !important;
                }
                ${root} #source-verifier-sidebar .oo-ui-optionWidget-highlighted {
                    background: var(--sv-bg-hover) !important;
                }
                ${root} #source-verifier-sidebar .oo-ui-optionWidget-selected {
                    background: ${accent} !important;
                    color: white !important;
                }
                ${root} #source-verifier-sidebar textarea {
                    background: var(--sv-bg-2) !important;
                    color: var(--sv-ink) !important;
                    border-color: var(--sv-border) !important;
                }
            `;
        }

        createStyles() {
            const accent = this.getCurrentColor();
            const tokens = this.styleTokens(accent);
            // The panel's outer edge (docked to the screen) and its inner edge
            // (facing the article, carrying the border and resize handle).
            // Everything inside the panel uses logical properties instead, so
            // it mirrors with the sidebar's own dir attribute.
            const dock = this.dockSide === 'left' ? 'left' : 'right';
            const inner = dock === 'left' ? 'right' : 'left';

            const style = document.createElement('style');
            style.id = 'source-verifier-styles';
            style.textContent = `
                :root {${tokens.light}}
                html.skin-theme-clientpref-night {${tokens.dark}}
                @media (prefers-color-scheme: dark) {
                    html.skin-theme-clientpref-os {${tokens.dark}}
                }
                ${this.darkOnlyStyles('html.skin-theme-clientpref-night', accent)}
                @media (prefers-color-scheme: dark) {
                    ${this.darkOnlyStyles('html.skin-theme-clientpref-os', accent)}
                }

                #source-verifier-sidebar {
                    position: fixed;
                    top: 0;
                    ${dock}: 0;
                    width: ${this.sidebarWidth};
                    height: 100vh;
                    background: var(--sv-bg);
                    color: var(--sv-ink);
                    border-${inner}: 2px solid var(--sv-accent-fg);
                    box-shadow: ${dock === 'right' ? '-2px' : '2px'} 0 8px var(--sv-shadow);
                    z-index: 10000;
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                    font-size: 14px;
                    display: flex;
                    flex-direction: column;
                    transition: all 0.3s ease;
                }
                #verifier-sidebar-header {
                    background: var(--sv-accent);
                    color: white;
                    padding: 12px 15px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-shrink: 0;
                }
                #verifier-sidebar-header h3 {
                    margin: 0;
                    font-size: 16px;
                    flex: 1;
                }
                #verifier-logo {
                    width: 26px;
                    height: 20px;
                    flex-shrink: 0;
                    display: block;
                }
                #verifier-status-strip {
                    display: flex;
                    align-items: center;
                    gap: 7px;
                    padding: 6px 15px;
                    background: var(--sv-bg-2);
                    border-bottom: 1px solid var(--sv-border);
                    font-size: 12px;
                    color: var(--sv-ink-4);
                    flex-shrink: 0;
                }
                #verifier-status-dot {
                    width: 7px;
                    height: 7px;
                    border-radius: 50%;
                    flex-shrink: 0;
                    background: var(--sv-seg-supported);
                }
                #verifier-status-dot.blocked {
                    background: var(--sv-seg-partial);
                }
                #verifier-status-text {
                    flex: 1;
                    min-width: 0;
                }
                #verifier-status-settings {
                    flex-shrink: 0;
                    color: var(--sv-accent-fg);
                }
                #verifier-main-view, #verifier-settings-view {
                    display: flex;
                    flex-direction: column;
                    gap: 15px;
                }
                #verifier-settings-view h4 {
                    margin: 0;
                    color: var(--sv-accent-fg);
                    font-size: 14px;
                    font-weight: bold;
                }
                #verifier-key-buttons {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                #verifier-key-buttons .oo-ui-buttonElement,
                #verifier-key-buttons .oo-ui-buttonElement-button {
                    width: 100%;
                    justify-content: center;
                }
                #verifier-provider-model {
                    margin-top: 4px;
                    font-size: 11px;
                    color: var(--sv-ink-5);
                    word-break: break-all;
                }
                #verifier-accuracy-note {
                    padding: 10px;
                    background: var(--sv-bg-2);
                    border: 1px solid var(--sv-border);
                    border-radius: 4px;
                    font-size: 12px;
                    line-height: 1.5;
                    color: var(--sv-ink-4);
                }
                #verifier-accuracy-note strong {
                    display: block;
                    margin-bottom: 3px;
                    color: var(--sv-ink);
                }
                #verifier-privacy-note, #verifier-version-note {
                    font-size: 11px;
                    color: var(--sv-ink-5);
                }
                #verifier-version-note a {
                    color: var(--sv-accent-fg);
                }
                #verifier-settings-done-container .oo-ui-buttonElement,
                #verifier-settings-done-container .oo-ui-buttonElement-button {
                    width: 100%;
                    justify-content: center;
                }
                #verifier-idle-view {
                    text-align: center;
                    padding: 22px 12px 8px;
                }
                #verifier-idle-glyph {
                    display: inline-block;
                    font-size: 15px;
                    font-weight: bold;
                    color: var(--sv-accent-fg);
                    background: var(--sv-bg-2);
                    border: 1px solid var(--sv-border);
                    border-radius: 6px;
                    padding: 5px 10px;
                    margin-bottom: 12px;
                }
                #verifier-idle-text {
                    margin: 0 auto;
                    max-width: 30em;
                    font-size: 13px;
                    line-height: 1.5;
                    color: var(--sv-ink-4);
                }
                #verifier-verdict-attrib {
                    font-size: 10px;
                    letter-spacing: 0.09em;
                    text-transform: uppercase;
                    color: var(--sv-ink-5);
                    margin-bottom: 4px;
                }
                #verifier-verdict-next {
                    margin-top: 8px;
                    font-size: 12px;
                    line-height: 1.45;
                    color: var(--sv-ink-4);
                }
                #verifier-sidebar-controls {
                    display: flex;
                    gap: 4px;
                }
                /* The header sits on the accent colour in both themes, so its
                   controls are always white-on-purple rather than following the
                   panel's ink. The double-id specificity is what lets these beat
                   the theme-wide OOUI overrides in darkOnlyStyles(). */
                #source-verifier-sidebar #verifier-sidebar-header .oo-ui-buttonElement-button {
                    background: transparent !important;
                    border-color: transparent !important;
                    box-shadow: none !important;
                }
                #source-verifier-sidebar #verifier-sidebar-header .oo-ui-buttonElement-button:hover {
                    background: var(--sv-header-hover) !important;
                }
                /* brightness(0) flattens the icon to black whatever it started
                   as, then invert(1) makes it white — reliable for OOUI's
                   bitmap-ish icons in either theme. */
                #source-verifier-sidebar #verifier-sidebar-header .oo-ui-iconElement-icon {
                    filter: brightness(0) invert(1) !important;
                    opacity: 0.9;
                }
                #source-verifier-sidebar #verifier-sidebar-header .oo-ui-buttonElement-button:hover .oo-ui-iconElement-icon {
                    opacity: 1;
                }
                #verifier-sidebar-content {
                    background: var(--sv-bg);
                    color: var(--sv-ink);
                    padding: 15px;
                    flex: 1;
                    overflow-y: auto;
                    display: flex;
                    flex-direction: column;
                    gap: 15px;
                }
                #verifier-controls {
                    flex-shrink: 0;
                }
                #verifier-provider-container {
                    margin-bottom: 10px;
                }
                #verifier-provider-info {
                    font-size: 12px;
                    color: var(--sv-ink-4);
                    margin-bottom: 10px;
                    padding: 8px;
                    background: var(--sv-bg-2);
                    border-radius: 4px;
                }
                #verifier-provider-info.free-provider {
                    background: var(--sv-free-bg);
                    color: var(--sv-free-fg);
                }
                #verifier-provider-info.free-provider a {
                    color: inherit;
                    text-decoration: underline;
                }
                #verifier-claim-scope-label {
                    font-size: 12px;
                    font-weight: bold;
                    color: var(--sv-ink-4);
                    margin-bottom: 4px;
                }
                #verifier-claim-scope-container {
                    margin-bottom: 6px;
                }
                #verifier-claim-scope-note {
                    font-size: 12px;
                    color: var(--sv-ink-4);
                    margin-bottom: 10px;
                }
                #verifier-severity-note {
                    font-size: 12px;
                    color: var(--sv-ink-4);
                    margin-bottom: 10px;
                }
                #verifier-buttons-container {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                #verifier-buttons-container .oo-ui-buttonElement {
                    width: 100%;
                }
                #verifier-buttons-container .oo-ui-buttonElement-button {
                    width: 100%;
                    justify-content: center;
                }
                #verifier-claim-section, #verifier-source-section, #verifier-results {
                    flex-shrink: 0;
                }
                #verifier-claim-section h4, #verifier-source-section h4, #verifier-results h4 {
                    margin: 0 0 8px 0;
                    color: var(--sv-accent-fg);
                    font-size: 14px;
                    font-weight: bold;
                }
                #verifier-claim-text, #verifier-source-text {
                    padding: 10px;
                    background: var(--sv-bg-2);
                    border: 1px solid var(--sv-border);
                    border-radius: 4px;
                    color: var(--sv-ink);
                    font-size: 13px;
                    line-height: 1.4;
                    max-height: 120px;
                    overflow-y: auto;
                }
                /* Source text is in the source's language, not the wiki's: an
                   English source cited on he.wikipedia has to read left to
                   right inside a right-to-left panel. plaintext picks each
                   paragraph's direction from its first strong character. The
                   claim is left out on purpose — it is in the article's own
                   language, and a Hebrew claim opening with a Latin name would
                   be flipped the wrong way by the same heuristic. */
                #verifier-source-text,
                #verifier-source-textarea-container textarea,
                .sv-quote-text {
                    unicode-bidi: plaintext;
                }
                #verifier-source-input-container {
                    margin-top: 10px;
                }
                #verifier-source-override-container .verifier-override-link .oo-ui-buttonElement-button {
                    padding: 0;
                    min-height: 0;
                    font-weight: normal;
                }
                #verifier-source-override-container .verifier-override-link .oo-ui-labelElement-label {
                    font-size: 12px;
                    color: var(--sv-quiet-fg);
                    text-decoration: underline;
                    text-decoration-color: var(--sv-quiet-deco);
                    text-underline-offset: 2px;
                }
                #verifier-source-override-container .verifier-override-link:hover .oo-ui-labelElement-label {
                    color: var(--sv-quiet-fg-hover);
                    text-decoration-color: var(--sv-quiet-deco-hover);
                }
                #verifier-source-pdf-row {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-wrap: wrap;
                    margin-bottom: 8px;
                }
                #verifier-source-pdf-input {
                    display: none;
                }
                #verifier-source-pdf-label {
                    display: inline-block;
                    padding: 4px 10px;
                    font-size: 13px;
                    color: var(--sv-ink);
                    background: var(--sv-ctl-bg);
                    border: 1px solid var(--sv-ctl-bd);
                    border-radius: 4px;
                    cursor: pointer;
                    user-select: none;
                }
                #verifier-source-pdf-label:hover {
                    background: var(--sv-ctl-bg-hover);
                    border-color: var(--sv-ctl-bd-hover);
                }
                #verifier-source-pdf-hint {
                    font-size: 12px;
                    color: var(--sv-ink-subtle);
                }
                #verifier-source-textarea-container .oo-ui-inputWidget {
                    width: 100%;
                }
                #verifier-source-textarea-container textarea {
                    min-height: 120px;
                    font-size: 13px;
                    font-family: monospace;
                }
                #verifier-verdict {
                    padding: 12px;
                    border-radius: 4px;
                    font-size: 14px;
                    font-weight: bold;
                    text-align: center;
                    margin-bottom: 10px;
                    color: var(--sv-ink);
                }
                #verifier-verdict.supported {
                    background: var(--sv-ok-bg);
                    color: var(--sv-ok-fg);
                    border: 1px solid var(--sv-ok-bd);
                }
                #verifier-verdict.partially-supported {
                    background: var(--sv-warn-bg);
                    color: var(--sv-warn-fg);
                    border: 1px solid var(--sv-warn-bd);
                }
                #verifier-verdict.not-supported {
                    background: var(--sv-err-bg);
                    color: var(--sv-err-fg);
                    border: 1px solid var(--sv-err-bd);
                }
                #verifier-verdict.source-unavailable {
                    background: var(--sv-na-bg);
                    color: var(--sv-na-fg);
                    border: 1px solid var(--sv-na-bd);
                }
                #verifier-comments {
                    padding: 10px;
                    background: var(--sv-bg-3);
                    border: 1px solid var(--sv-border);
                    border-radius: 4px;
                    color: var(--sv-ink);
                    font-size: 13px;
                    line-height: 1.5;
                    max-height: 300px;
                    overflow-y: auto;
                }

                /* Evidence block: the passage the model quoted from the source,
                   shown only once it has been located in that source (see
                   core/quote.js). Same markup in the sidebar and in report
                   cards, so one rule set covers both. */
                .sv-quote {
                    margin-bottom: 8px;
                    padding: 8px 10px;
                    background: var(--sv-bg-inset);
                    border-inline-start: 3px solid var(--sv-accent);
                    border-radius: 3px;
                    border-start-start-radius: 0;
                    border-end-start-radius: 0;
                }
                .sv-quote-label {
                    display: block;
                    margin-bottom: 3px;
                    font-size: 10px;
                    font-weight: 600;
                    letter-spacing: 0.04em;
                    text-transform: uppercase;
                    color: var(--sv-ink-subtle);
                }
                .sv-quote-text {
                    font-size: 13px;
                    line-height: 1.5;
                    font-style: italic;
                    color: var(--sv-ink-2);
                    max-height: 200px;
                    overflow-y: auto;
                }
                #verifier-action-container {
                    margin-top: 10px;
                }
                /* Direct children only. "Edit Section" is the panel's primary
                   call to action and is appended straight to this container, so
                   it spans the full width. The feedback controls live in a
                   .verifier-feedback wrapper inside the same container, and an
                   unscoped rule stretched every one of their buttons too —
                   which is what made Yes/No/Comment and the correction chips
                   shrink to unrelated widths instead of sitting as a row. */
                #verifier-action-container > .oo-ui-buttonElement {
                    width: 100%;
                }
                #verifier-title-link {
                    color: white;
                    text-decoration: none;
                }
                #verifier-title-link:hover {
                    text-decoration: underline;
                }
                #verifier-action-container > .oo-ui-buttonElement > .oo-ui-buttonElement-button {
                    width: 100%;
                    justify-content: center;
                }
                .verifier-action-hint {
                    font-size: 11px;
                    color: var(--sv-ink-hint);
                    margin-top: 4px;
                    text-align: center;
                }
                #verifier-resize-handle {
                    position: absolute;
                    ${inner}: 0;
                    top: 0;
                    width: 4px;
                    height: 100%;
                    background: transparent;
                    cursor: ew-resize;
                    z-index: 10001;
                }
                #verifier-resize-handle:hover {
                    background: var(--sv-accent-fg);
                    opacity: 0.5;
                }
                #ca-verifier a, #t-verifier a {
                    color: var(--sv-accent-fg) !important;
                    text-decoration: none !important;
                }
                #ca-verifier a:hover, #t-verifier a:hover {
                    text-decoration: underline !important;
                }
                body {
                    margin-${dock}: ${this.isVisible ? this.sidebarWidth : '0'};
                    transition: margin-${dock} 0.3s ease;
                }
                .verifier-error {
                    color: var(--sv-error-fg);
                    background: var(--sv-error-bg);
                    border: 1px solid var(--sv-error-bd);
                    padding: 8px;
                    border-radius: 4px;
                }
                .verifier-truncation-warning {
                    margin-top: 6px;
                    padding: 6px 8px;
                    font-size: 12px;
                    color: var(--sv-warn-fg);
                    background: var(--sv-warn-bg);
                    border: 1px solid var(--sv-warn-bd);
                    border-radius: 4px;
                }
                body.verifier-sidebar-hidden {
                    margin-${dock}: 0 !important;
                }
                body.verifier-sidebar-hidden #source-verifier-sidebar {
                    display: none;
                }
                /* Wikipedia's #mw-teleport-target wraps OOUI dialogs and has
                   z-index: 450, which creates a stacking context that caps
                   any z-index we set on the inner modal. Lift the wrapper
                   itself above the sidebar (z-index 10000) so confirmation
                   dialogs render on top instead of being hidden behind it. */
                #mw-teleport-target {
                    z-index: 10002 !important;
                }
                /* ===== The report (Verify All) =====
                   One type scale for the whole report: 13px ink for what a row
                   is about, 12px muted for everything said about it, semibold
                   only for a reference, a verdict and a section's name. The
                   accent colour marks what can be clicked. A verdict's colour
                   appears once per row, as its stripe, and in the distribution
                   bar and the chips that are its legend. No tinted pills, no
                   italics, no small capitals: each of those was one more kind
                   of text for the eye to sort out. */
                #verifier-saved-reports,
                #verifier-report-view {
                    font-size: 13px;
                    line-height: 1.45;
                    color: var(--sv-ink);
                }
                #verifier-saved-reports button,
                #verifier-report-view button {
                    margin: 0;
                    padding: 0;
                    font: inherit;
                    color: inherit;
                    background: none;
                    border: none;
                    cursor: pointer;
                }
                #verifier-saved-reports summary,
                #verifier-report-view summary {
                    list-style: none;
                    cursor: pointer;
                }
                #verifier-saved-reports summary::-webkit-details-marker,
                #verifier-report-view summary::-webkit-details-marker {
                    display: none;
                }
                #verifier-saved-reports button:focus-visible,
                #verifier-saved-reports summary:focus-visible,
                #verifier-report-view button:focus-visible,
                #verifier-report-view summary:focus-visible {
                    outline: 2px solid var(--sv-accent-fg);
                    outline-offset: 1px;
                }

                /* Every disclosure in the report (a section, a row, a folded
                   list, the Copy menu) uses this chevron: it points along the
                   text while closed and down while open. */
                #verifier-saved-reports .sv-chevron,
                #verifier-report-view .sv-chevron {
                    display: inline-block;
                    flex-shrink: 0;
                    width: 5px;
                    height: 5px;
                    border: solid currentColor;
                    border-width: 0 1.5px 1.5px 0;
                    transform: rotate(-45deg);
                    transition: transform 0.12s;
                }
                #source-verifier-sidebar[dir="rtl"] #verifier-saved-reports .sv-chevron,
                #source-verifier-sidebar[dir="rtl"] #verifier-report-view .sv-chevron {
                    transform: rotate(135deg);
                }
                #source-verifier-sidebar #verifier-report-back .sv-chevron {
                    transform: rotate(135deg);
                }
                #source-verifier-sidebar[dir="rtl"] #verifier-report-back .sv-chevron {
                    transform: rotate(-45deg);
                }
                #source-verifier-sidebar #verifier-report-view details[open] > summary > .sv-chevron,
                #source-verifier-sidebar #verifier-saved-reports .sv-menu > summary > .sv-chevron,
                #source-verifier-sidebar #verifier-report-view .sv-menu > summary > .sv-chevron,
                #source-verifier-sidebar #verifier-report-view .sv-finding.sv-expanded > .sv-finding-head .sv-chevron {
                    margin-block-start: -3px;
                    transform: rotate(45deg);
                }

                /* The bar: what a run is doing and Stop while it runs; Back
                   and Copy report once it is over. */
                #verifier-report-bar {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    min-height: 26px;
                    margin-bottom: 8px;
                }
                #verifier-report-phase {
                    flex: 1;
                    min-width: 0;
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }
                #verifier-report-copy {
                    margin-inline-start: auto;
                }
                #verifier-report-view:not(.sv-running) #verifier-report-phase,
                #verifier-report-view:not(.sv-running) #verifier-report-stop,
                #verifier-report-view:not(.sv-running) #verifier-report-progress,
                #verifier-report-view.sv-running #verifier-report-back,
                #verifier-report-view.sv-running #verifier-report-copy {
                    display: none;
                }
                #verifier-report-progress {
                    height: 3px;
                    margin-bottom: 12px;
                    background: var(--sv-track);
                    border-radius: 2px;
                    overflow: hidden;
                }
                .verifier-progress-fill {
                    width: 0;
                    height: 100%;
                    background: var(--sv-accent-fg);
                    transition: width 0.3s ease;
                }

                /* One pill for every small control: the bar's buttons, the
                   filter chips, the sort order. */
                #verifier-saved-reports .sv-btn,
                #verifier-report-view .sv-btn,
                #verifier-report-view .sv-chip {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 2px 10px;
                    font-size: 12px;
                    line-height: 20px;
                    white-space: nowrap;
                    color: var(--sv-ink);
                    background: var(--sv-bg);
                    border: 1px solid var(--sv-border-chip);
                    border-radius: 13px;
                }
                #verifier-saved-reports .sv-btn:hover,
                #verifier-report-view .sv-btn:hover,
                #verifier-report-view .sv-chip:hover {
                    border-color: var(--sv-border-chip-hover);
                }
                #verifier-report-view .sv-btn:disabled {
                    opacity: 0.5;
                    cursor: default;
                }
                #verifier-report-view .sv-btn-quiet,
                #verifier-report-view .sv-btn-quiet:hover {
                    padding-inline: 4px;
                    color: var(--sv-accent-fg);
                    background: none;
                    border-color: transparent;
                }
                #verifier-report-view .sv-btn-quiet:hover {
                    text-decoration: underline;
                }
                #verifier-report-view .sv-chip-selected,
                #verifier-report-view .sv-chip-selected:hover {
                    color: var(--sv-accent-fg);
                    border-color: var(--sv-accent-fg);
                }
                #verifier-report-view .verifier-chip-off {
                    color: var(--sv-ink-4);
                    border-style: dashed;
                }
                .sv-dot {
                    box-sizing: border-box;
                    width: 8px;
                    height: 8px;
                    border: 1.5px solid var(--sv-seg-error);
                    border-radius: 50%;
                    background: var(--sv-seg-error);
                }
                .sv-dot-supported { border-color: var(--sv-seg-supported); background: var(--sv-seg-supported); }
                .sv-dot-partial { border-color: var(--sv-seg-partial); background: var(--sv-seg-partial); }
                .sv-dot-not-supported { border-color: var(--sv-seg-not-supported); background: var(--sv-seg-not-supported); }
                .sv-dot-unavailable { border-color: var(--sv-seg-unavailable); background: var(--sv-seg-unavailable); }
                #verifier-report-view .verifier-chip-off .sv-dot {
                    background: transparent;
                }

                /* The Copy report menu: a <details> whose list floats under
                   its button. */
                #verifier-saved-reports .sv-menu,
                #verifier-report-view .sv-menu {
                    position: relative;
                }
                #verifier-saved-reports .sv-menu-list,
                #verifier-report-view .sv-menu-list {
                    position: absolute;
                    inset-block-start: calc(100% + 4px);
                    inset-inline-end: 0;
                    z-index: 5;
                    display: flex;
                    flex-direction: column;
                    min-width: 100%;
                    padding: 4px 0;
                    background: var(--sv-bg);
                    border: 1px solid var(--sv-border-chip);
                    border-radius: 6px;
                    box-shadow: 0 2px 8px var(--sv-shadow);
                }
                #verifier-saved-reports .sv-menu-list button,
                #verifier-report-view .sv-menu-list button {
                    padding: 5px 12px;
                    font-size: 12px;
                    text-align: start;
                    white-space: nowrap;
                }
                #verifier-saved-reports .sv-menu-list button:hover,
                #verifier-saved-reports .sv-menu-list button:focus-visible,
                #verifier-report-view .sv-menu-list button:hover,
                #verifier-report-view .sv-menu-list button:focus-visible {
                    background: var(--sv-bg-2);
                    outline: none;
                }

                /* Sections: one per check, all alike. A header (chevron,
                   name, a few words of status) that opens and closes it. */
                #verifier-report-lead:empty,
                #verifier-report-uncited:empty {
                    display: none;
                }
                #verifier-report-view .sv-section {
                    border-top: 1px solid var(--sv-border);
                }
                #verifier-report-view .sv-section > summary {
                    display: flex;
                    align-items: baseline;
                    gap: 10px;
                    padding: 10px 0;
                }
                #verifier-report-view .sv-section > summary > .sv-chevron,
                #verifier-report-view .sv-sublist > summary > .sv-chevron {
                    align-self: center;
                    margin-inline-start: 2px;
                    color: var(--sv-ink-4);
                }
                .sv-section-title {
                    font-weight: 600;
                }
                .sv-section-status {
                    margin-inline-start: auto;
                    font-size: 12px;
                    color: var(--sv-ink-4);
                    text-align: end;
                }
                .sv-section-body {
                    padding-bottom: 6px;
                }
                .sv-section-note {
                    margin-bottom: 8px;
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }

                /* The citations' toolbar: how the verdicts are distributed,
                   and the chips that count, name and filter them. */
                #verifier-report-summary:empty,
                #verifier-report-hidden-note:empty,
                #verifier-report-meta:empty {
                    display: none;
                }
                .verifier-summary-bar {
                    display: flex;
                    height: 4px;
                    margin-bottom: 10px;
                    border-radius: 2px;
                    overflow: hidden;
                    background: var(--sv-track);
                }
                .verifier-summary-bar .seg-supported { background: var(--sv-seg-supported); }
                .verifier-summary-bar .seg-partial { background: var(--sv-seg-partial); }
                .verifier-summary-bar .seg-not-supported { background: var(--sv-seg-not-supported); }
                .verifier-summary-bar .seg-unavailable { background: var(--sv-seg-unavailable); }
                .verifier-summary-bar .seg-error { background: var(--sv-seg-error); }
                .verifier-summary-bar .seg-skipped { background: var(--sv-seg-error); }
                #verifier-report-view .sv-chips {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 6px;
                    margin-bottom: 8px;
                }
                #verifier-report-summary > .sv-chips:last-child {
                    margin-bottom: 12px;
                }
                .verifier-sort-label {
                    margin-inline-end: 2px;
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }

                /* Rows. No height cap and no scrollbar of its own: the sidebar
                   is the report's one scroll area. A capped, scrolling list
                   inside the scrolling sidebar sent the wheel to whichever of
                   the two was under the pointer, and past the list's end into
                   whatever followed it. */
                #verifier-report-results,
                #verifier-report-view .sv-rows {
                    display: flex;
                    flex-direction: column;
                    border-top: 1px solid var(--sv-border-2);
                }
                #verifier-report-results:empty,
                #verifier-report-view .sv-rows:empty {
                    display: none;
                }
                #verifier-report-results.filter-hide-supported .verifier-report-card.verdict-supported,
                #verifier-report-results.filter-hide-partial .verifier-report-card.verdict-partial,
                #verifier-report-results.filter-hide-not-supported .verifier-report-card.verdict-not-supported,
                #verifier-report-results.filter-hide-unavailable .verifier-report-card.verdict-unavailable,
                #verifier-report-results.filter-hide-error .verifier-report-card.verdict-error,
                #verifier-report-results.filter-hide-skipped .verifier-report-card.verdict-skipped {
                    display: none;
                }
                .verifier-filter-empty,
                #verifier-report-hidden-note {
                    padding: 8px 0 2px;
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }
                .sv-finding {
                    position: relative;
                    padding-block: 8px;
                    padding-inline: 12px 4px;
                    border-bottom: 1px solid var(--sv-border-2);
                    cursor: pointer;
                }
                /* The verdict's colour, once: a stripe down the row. */
                .sv-finding::before {
                    content: '';
                    position: absolute;
                    inset-block: 0;
                    inset-inline-start: 0;
                    width: 3px;
                    background: var(--sv-stripe-neutral);
                }
                .sv-finding.verdict-supported::before { background: var(--sv-seg-supported); }
                .sv-finding.verdict-partial::before { background: var(--sv-seg-partial); }
                .sv-finding.verdict-not-supported::before { background: var(--sv-seg-not-supported); }
                .sv-finding.verdict-unavailable::before { background: var(--sv-seg-unavailable); }
                .sv-finding.verdict-error::before { background: var(--sv-seg-error); }
                .sv-finding.verdict-skipped::before {
                    background: repeating-linear-gradient(to bottom, var(--sv-seg-error) 0 4px, transparent 4px 8px);
                }
                .sv-finding:hover {
                    background: var(--sv-bg-2);
                }
                /* Open, a row is for reading: only its head still closes it. */
                .sv-finding.sv-expanded {
                    background: var(--sv-bg-2);
                    cursor: auto;
                }
                .sv-finding.sv-expanded > .sv-finding-head {
                    cursor: pointer;
                }
                .sv-finding-flash {
                    box-shadow: inset 0 0 0 2px var(--sv-accent-fg);
                }
                .sv-finding-head {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .sv-finding-headline {
                    flex: 1;
                    min-width: 0;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .sv-finding-ref {
                    margin-inline-end: 6px;
                    font-weight: 600;
                }
                .sv-verdict {
                    font-weight: 600;
                }
                .sv-finding-tag {
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }
                .sv-finding-verdict > * + *::before {
                    content: ' · ';
                    font-weight: 400;
                    color: var(--sv-ink-4);
                }
                #verifier-report-view .sv-finding-toggle {
                    display: inline-flex;
                    flex-shrink: 0;
                    align-items: center;
                    justify-content: center;
                    width: 20px;
                    height: 20px;
                    border-radius: 3px;
                    color: var(--sv-ink-4);
                }
                .sv-finding-claim {
                    margin-top: 2px;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                .sv-finding-comment {
                    display: -webkit-box;
                    -webkit-box-orient: vertical;
                    -webkit-line-clamp: 3;
                    margin-top: 2px;
                    overflow: hidden;
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }
                .sv-finding.sv-expanded > .sv-finding-head > .sv-finding-headline,
                .sv-finding.sv-expanded > .sv-finding-claim {
                    white-space: normal;
                }
                .sv-finding.sv-expanded > .sv-finding-comment {
                    display: block;
                    overflow: visible;
                }

                /* A row's details: the evidence, the caveats, what to do. */
                .sv-finding-details,
                .verifier-report-group-collective {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    font-size: 12px;
                }
                .sv-finding-details {
                    margin-top: 8px;
                }
                .sv-finding-details[hidden],
                .sv-finding-details > :empty,
                .verifier-report-group-collective > :empty,
                .sv-finding-links:empty {
                    display: none;
                }
                .sv-finding-note {
                    color: var(--sv-ink-4);
                }
                /* The quote and the subclaims are shared with the single
                   check's view, which styles them its own way. Here they
                   follow the report's type scale. */
                #verifier-report-view .sv-quote {
                    margin: 0;
                    padding: 0;
                    padding-inline-start: 10px;
                    background: none;
                    border-radius: 0;
                    border-inline-start: 2px solid var(--sv-border-chip);
                }
                #verifier-report-view .sv-quote-label {
                    margin: 0;
                    font-size: 12px;
                    font-weight: 400;
                    letter-spacing: 0;
                    text-transform: none;
                    color: var(--sv-ink-4);
                }
                #verifier-report-view .sv-quote-text {
                    max-height: none;
                    overflow: visible;
                    font-size: 12px;
                    font-style: normal;
                    line-height: inherit;
                    color: var(--sv-ink);
                }
                #verifier-report-view .sv-subclaims {
                    display: grid;
                    grid-template-columns: max-content 1fr;
                    gap: 2px 10px;
                    margin: 0;
                    padding: 0;
                    list-style: none;
                    color: var(--sv-ink);
                }
                #verifier-report-view .sv-subclaim {
                    display: contents;
                }
                #verifier-report-view .sv-subclaim-status {
                    font-weight: 400;
                    color: var(--sv-ink-4);
                }
                #verifier-report-view .sv-subclaim-minor {
                    color: var(--sv-ink-4);
                }
                .sv-finding-actions {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: baseline;
                    justify-content: space-between;
                    gap: 4px 14px;
                }
                .sv-finding-links {
                    display: inline-flex;
                    flex-wrap: wrap;
                    gap: 4px 14px;
                }
                #verifier-report-view .sv-link,
                #verifier-report-meta a {
                    color: var(--sv-accent-fg);
                    text-decoration: none;
                }
                #verifier-report-view .sv-link:hover,
                #verifier-report-meta a:hover {
                    text-decoration: underline;
                }
                /* "Was this right?" in a row: the same controls as under a
                   single check, as quiet text links. */
                #verifier-report-view .verifier-feedback {
                    margin: 0;
                    padding: 0;
                    border: none;
                }
                #verifier-report-view .verifier-feedback-row {
                    gap: 2px 4px;
                }
                #verifier-report-view .verifier-feedback-prompt {
                    margin-inline-end: 4px;
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }
                #source-verifier-sidebar #verifier-report-view .verifier-feedback-row .oo-ui-buttonElement-button {
                    min-width: 0;
                    min-height: 0;
                    padding: 1px 5px;
                    font-size: 12px;
                    font-weight: 400;
                    color: var(--sv-accent-fg);
                }
                #source-verifier-sidebar #verifier-report-view .verifier-feedback-row .oo-ui-iconElement-icon {
                    display: none;
                }
                #source-verifier-sidebar #verifier-report-view .verifier-feedback-row .oo-ui-labelElement-label {
                    margin: 0;
                    color: inherit;
                }
                #verifier-report-view .verifier-feedback-status {
                    font-size: 12px;
                }
                #verifier-report-view .verifier-feedback-status.is-done {
                    color: var(--sv-ink);
                }
                /* After a No, the chips asking what the verdict should have
                   been: the same pill as the filters. Their labels are the
                   verdict constants, in capitals; here they read like the
                   verdicts in the rows. */
                #source-verifier-sidebar #verifier-report-view .verifier-feedback-chip .oo-ui-buttonElement-button {
                    padding: 2px 10px;
                    font-size: 12px;
                    font-weight: 400;
                    color: var(--sv-ink);
                    background: var(--sv-bg);
                    border: 1px solid var(--sv-border-chip);
                    border-radius: 13px;
                }
                #source-verifier-sidebar #verifier-report-view .verifier-feedback-chip .oo-ui-labelElement-label {
                    display: inline-block;
                    color: inherit;
                    text-transform: lowercase;
                }
                #source-verifier-sidebar #verifier-report-view .verifier-feedback-chip .oo-ui-labelElement-label::first-letter {
                    text-transform: uppercase;
                }

                /* A group's sources: rows inside its open row. */
                #verifier-report-view .sv-finding .sv-finding {
                    padding-block: 6px;
                }
                #verifier-report-view .sv-finding .sv-finding:last-child {
                    border-bottom: none;
                }
                #verifier-report-view .sv-finding .sv-finding:hover,
                #verifier-report-view .sv-finding .sv-finding.sv-expanded {
                    background: var(--sv-bg);
                }
                /* Individual verdicts within a group stay secondary to its
                   combined one. */
                .verifier-report-group-row .sv-verdict {
                    font-weight: 400;
                }

                /* Folded lists inside a section: the covered lead sentences,
                   the set-aside lead citations. */
                #verifier-report-view .sv-sublist > summary {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 8px 0;
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }
                .sv-sublist ul {
                    margin: 0 0 8px;
                    padding-inline-start: 30px;
                    font-size: 12px;
                }
                .sv-sublist-note {
                    margin: 0 0 8px;
                    padding-inline-start: 17px;
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }
                .sv-lead-section {
                    color: var(--sv-ink-4);
                }

                /* Previous reports, under Verify All in the main view: a
                   line per saved report, with the report bar's own Copy
                   report menu. */
                #verifier-saved-reports:empty {
                    display: none;
                }
                #verifier-saved-reports {
                    margin-top: 12px;
                    padding-top: 10px;
                    border-top: 1px solid var(--sv-border);
                }
                .sv-saved-title {
                    font-weight: 600;
                }
                .sv-saved-note,
                .sv-saved-counts {
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }
                .sv-saved-report {
                    display: flex;
                    align-items: flex-start;
                    justify-content: space-between;
                    gap: 12px;
                    margin-top: 10px;
                }
                .sv-saved-text {
                    min-width: 0;
                }
                .sv-saved-copy {
                    flex-shrink: 0;
                }

                /* The run's own facts, at the foot of the report. */
                #verifier-report-meta {
                    padding-top: 10px;
                    border-top: 1px solid var(--sv-border);
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }
                .reason-type-tag {
                    display: inline-block;
                    font-size: 11px;
                    padding: 1px 6px;
                    border-radius: 3px;
                    margin-inline-start: 6px;
                    font-weight: normal;
                    vertical-align: middle;
                }
                .reason-type-contradiction { background: var(--sv-err-bg); color: var(--sv-err-fg); }
                .reason-type-omission { background: var(--sv-warn-bg); color: var(--sv-warn-fg); }

                /* Severity block (opt-in; core/severity.js). Same markup in the
                   sidebar and on report cards. */
                .sv-severity {
                    margin-top: 6px;
                    font-size: 12px;
                }
                .sv-severity-label {
                    margin-inline-end: 6px;
                    font-size: 10px;
                    font-weight: 600;
                    letter-spacing: 0.04em;
                    text-transform: uppercase;
                    color: var(--sv-ink-subtle);
                }
                .sv-severity-badge {
                    display: inline-block;
                    padding: 1px 6px;
                    border-radius: 3px;
                    font-size: 11px;
                    background: var(--sv-na-bg);
                    color: var(--sv-na-fg);
                }
                .sv-severity-high { background: var(--sv-err-bg); color: var(--sv-err-fg); }
                .sv-severity-medium { background: var(--sv-warn-bg); color: var(--sv-warn-fg); }
                .sv-severity-pending {
                    font-size: 12px;
                    font-style: italic;
                    color: var(--sv-ink-subtle);
                }
                .sv-subclaims {
                    margin: 4px 0 0;
                    padding-inline-start: 16px;
                    color: var(--sv-ink-3);
                }
                .sv-subclaim {
                    margin: 2px 0;
                }
                .sv-subclaim-status {
                    font-weight: 600;
                }
                .sv-subclaim-contradicted .sv-subclaim-status { color: var(--sv-err-fg); }
                .sv-subclaim-absent .sv-subclaim-status { color: var(--sv-warn-fg); }
                .sv-subclaim-minor {
                    color: var(--sv-ink-subtle);
                }

                /* Lead check (core/lead-check.js): the report's lead section,
                   and the single-check note on a set-aside lead citation. */
                #verifier-lead-check-note {
                    font-size: 12px;
                    color: var(--sv-ink-4);
                    margin-bottom: 10px;
                }
                /* Uncited-text check (core/uncited-check.js): its settings.
                   Its report section is an .sv-section like the lead's. */
                #verifier-uncited-check-note {
                    font-size: 12px;
                    color: var(--sv-ink-4);
                    margin-bottom: 10px;
                }
                /* Knowledge check (core/knowledge-check.js): its setting, and
                   the model's comment in a doubted row's details. */
                #verifier-knowledge-check-note {
                    font-size: 12px;
                    color: var(--sv-ink-4);
                    margin-bottom: 10px;
                }
                .sv-knowledge-note {
                    margin-top: 6px;
                    font-size: 12px;
                    color: var(--sv-ink-4);
                }
                /* The doubted row's sign: quiet, beside the details toggle,
                   away from the verdict it is not about. */
                .sv-knowledge-sign {
                    flex-shrink: 0;
                    font-size: 12px;
                    color: var(--sv-ink-4);
                    cursor: default;
                }
                #verifier-uncited-only-link {
                    color: var(--sv-accent-fg);
                    text-decoration: none;
                    white-space: nowrap;
                }
                #verifier-uncited-only-link:hover {
                    text-decoration: underline;
                }
                #verifier-lead-note {
                    margin-top: 8px;
                    font-size: 12px;
                    line-height: 1.45;
                    color: var(--sv-warn-fg);
                }
                #verifier-lead-note:empty {
                    display: none;
                }
                .verifier-feedback {
                    margin-top: 6px;
                    padding-top: 6px;
                    border-top: 1px solid var(--sv-border-2);
                }
                .verifier-feedback-row,
                .verifier-feedback-correction {
                    display: flex;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 6px;
                }
                /* [hidden] has to be restated: the display:flex above outranks
                   the user-agent's [hidden] rule, so without this the
                   corrected-verdict chips show under every verdict — including
                   the thumbs-up they are meant to stay out of. */
                .verifier-feedback-correction[hidden] {
                    display: none;
                }
                .verifier-feedback-correction {
                    margin-top: 6px;
                }
                .verifier-feedback-prompt {
                    color: var(--sv-ink-subtle);
                    font-size: 11px;
                }
                /* The four verdicts are long enough to wrap in a 400px sidebar.
                   Giving the question its own line lets them wrap as one block
                   instead of one chip trailing the label and the rest below. */
                .verifier-feedback-correction .verifier-feedback-prompt {
                    flex-basis: 100%;
                }
                .verifier-feedback .oo-ui-buttonElement {
                    margin: 0;
                }
                /* OOUI gives a button min-height: 32px but leaves its line box
                   at the natural height of the text, and an inline-block puts
                   the leftover space entirely below — so the label sits high in
                   the box. Icons don't: they are absolutely positioned at
                   top: 50%, which is why this only reads as broken on the
                   correction chips, the one button here with no icon beside the
                   text. inline-flex centres the content vertically without
                   taking the button out of the inline flow; horizontal
                   placement is left alone, since the icon is out of flow and
                   centring the label would slide it under the icon. */
                .verifier-feedback .oo-ui-buttonElement-button {
                    display: inline-flex;
                    align-items: center;
                }
                /* Yes / No / Comment are the same widget — a frameless OOUI
                   button with an icon and a label — and deliberately carry no
                   styling of our own. Anything we add here is a way for the
                   three to stop matching, which is how the row ended up with
                   two emoji next to an icon-and-label button. */
                /* The ring marks the recorded answer. Both buttons are disabled
                   after the first click and OOUI dims them identically, so
                   without it the row forgets which way the editor voted. It is
                   an inset shadow rather than a border so nothing reflows. */
                .verifier-feedback .is-chosen .oo-ui-buttonElement-button {
                    box-shadow: inset 0 0 0 1px var(--sv-accent-fg);
                    border-radius: 2px;
                    background: var(--sv-bg-chip-hover);
                    color: var(--sv-ink-chip);
                    opacity: 1;
                }
                .verifier-feedback .is-chosen .oo-ui-labelElement-label {
                    color: var(--sv-ink-chip);
                    opacity: 1;
                }
                .verifier-feedback .is-dimmed {
                    opacity: 0.35;
                }
                .verifier-feedback-chip .oo-ui-buttonElement-button {
                    border: 1px solid var(--sv-border-chip);
                    border-radius: 10px;
                    background: var(--sv-bg-chip-off);
                    color: var(--sv-ink-chip-off);
                    font-size: 11px;
                    padding: 2px 8px;
                }
                .verifier-feedback-chip .oo-ui-buttonElement-button:hover {
                    border-color: var(--sv-border-chip-hover);
                    background: var(--sv-bg-chip-hover);
                }
                .verifier-feedback-status {
                    color: var(--sv-ink-subtle);
                    font-size: 11px;
                    margin-top: 4px;
                }
                .verifier-feedback-status:empty {
                    display: none;
                }
                /* The chips' own confirmation is a flex item, so it needs a full
                   row of its own to land under them rather than beside them. */
                .verifier-feedback-correction .verifier-feedback-status {
                    flex-basis: 100%;
                    margin-top: 2px;
                }
                /* The confirmation sits directly under whatever was clicked, so
                   it has to carry its own weight rather than blend into the
                   surrounding grey captions. */
                .verifier-feedback-status.is-done {
                    color: var(--sv-ok-fg);
                    font-weight: 600;
                }
                .verifier-feedback-status.is-done::before {
                    content: '✓ ';
                }
                .verifier-feedback-status.is-error {
                    color: var(--sv-error-fg);
                }
                #verifier-claim-group-indicator {
                    margin-top: 6px;
                    font-size: 11px;
                    color: var(--sv-ink-4);
                    line-height: 1.4;
                }
                #verifier-claim-group-indicator .group-active {
                    font-weight: bold;
                    color: var(--sv-accent-fg);
                }
                /* OOUI renders the icon span on every button, icon or not, so
                   the sibling selector alone puts this gap on labels with
                   nothing beside them — it was pushing the text in each
                   correction chip 4px right of centre. The widget root only
                   carries .oo-ui-iconElement when an icon was really set. */
                #source-verifier-sidebar .oo-ui-iconElement .oo-ui-iconElement-icon + .oo-ui-labelElement-label {
                    margin-inline-start: 4px;
                }

                .reference:hover {
                    background-color: var(--sv-ref-hover);
                    cursor: pointer;
                }
                .reference.verifier-active {
                    background-color: var(--sv-accent);
                    color: white;
                }
                ::highlight(sv-claim) {
                    background-color: var(--sv-warn-bg);
                    color: inherit;
                }
                .claim-highlight {
                    background-color: var(--sv-warn-bg);
                    border-inline-start: 3px solid var(--sv-accent-fg);
                    padding-inline-start: 5px;
                    margin-inline-start: -8px;
                }
            `;

            // createStyles() re-runs when the provider changes; replace the
            // previous sheet instead of stacking a new one on every switch.
            const previous = document.getElementById('source-verifier-styles');
            if (previous) previous.remove();
            document.head.appendChild(style);
        }
        
        createOOUIButtons() {
            this.buttons.close = new OO.ui.ButtonWidget({
                icon: 'close',
                title: this.t('Close'),
                framed: false,
                classes: ['verifier-close-button']
            });

            this.buttons.settings = new OO.ui.ButtonWidget({
                icon: 'settings',
                title: this.t('Settings'),
                framed: false,
                classes: ['verifier-settings-button']
            });

            this.buttons.settingsDone = new OO.ui.ButtonWidget({
                label: this.t('Done'),
                flags: ['primary', 'progressive']
            });

            // Shown in the main view when the chosen provider has no key, so the
            // blocked state offers the way out rather than just naming the problem.
            this.buttons.openSettings = new OO.ui.ButtonWidget({
                label: this.t('Open settings'),
                flags: ['primary', 'progressive'],
                icon: 'settings'
            });
            
            // Provider selector
            this.buttons.providerSelect = new OO.ui.DropdownWidget({
                menu: {
                    items: Object.keys(this.providers).map(key => 
                        new OO.ui.MenuOptionWidget({
                            data: key,
                            label: this.providers[key].name
                        })
                    )
                }
            });
            this.buttons.providerSelect.getMenu().selectItemByData(this.currentProvider);

            // Claim scope selector
            this.buttons.claimScopeSelect = new OO.ui.DropdownWidget({
                menu: {
                    items: [
                        new OO.ui.MenuOptionWidget({ data: 'paragraph', label: this.t('Full claim') }),
                        new OO.ui.MenuOptionWidget({ data: 'sentence', label: this.t('Last sentence only') })
                    ]
                }
            });
            this.buttons.claimScopeSelect.getMenu().selectItemByData(this.claimScope);

            // Severity ranking toggle
            this.buttons.severityToggle = new OO.ui.CheckboxInputWidget({ selected: this.severityEnabled });
            this.buttons.severityField = new OO.ui.FieldLayout(this.buttons.severityToggle, {
                label: this.t('Rank problems by severity'),
                align: 'inline'
            });

            // Lead check toggle
            this.buttons.leadCheckToggle = new OO.ui.CheckboxInputWidget({ selected: this.leadCheckEnabled });
            this.buttons.leadCheckField = new OO.ui.FieldLayout(this.buttons.leadCheckToggle, {
                label: this.t('Check the lead against the body'),
                align: 'inline'
            });

            // Uncited-text check toggle
            this.buttons.uncitedCheckToggle = new OO.ui.CheckboxInputWidget({ selected: this.uncitedCheckEnabled });
            this.buttons.uncitedCheckField = new OO.ui.FieldLayout(this.buttons.uncitedCheckToggle, {
                label: this.t('Check uncited text against general knowledge'),
                align: 'inline'
            });

            // Knowledge check toggle
            this.buttons.knowledgeCheckToggle = new OO.ui.CheckboxInputWidget({ selected: this.knowledgeCheckEnabled });
            this.buttons.knowledgeCheckField = new OO.ui.FieldLayout(this.buttons.knowledgeCheckToggle, {
                label: this.t('Check flagged citations against general knowledge'),
                align: 'inline'
            });

            this.buttons.setKey = new OO.ui.ButtonWidget({
                label: this.t('Set API Key'),
                flags: ['primary', 'progressive'],
                disabled: false
            });

            this.buttons.verify = new OO.ui.ButtonWidget({
                label: this.t('Verify Claim'),
                flags: ['primary', 'progressive'],
                icon: 'check',
                disabled: true
            });

            this.buttons.changeKey = new OO.ui.ButtonWidget({
                label: this.t('Change Key'),
                flags: ['safe'],
                icon: 'edit',
                disabled: false
            });

            this.buttons.removeKey = new OO.ui.ButtonWidget({
                label: this.t('Remove API Key'),
                flags: ['destructive'],
                icon: 'trash',
                disabled: false
            });

            // Source text input widgets
            this.sourceTextInput = new OO.ui.MultilineTextInputWidget({
                placeholder: this.t('Paste the source text here...'),
                rows: 6,
                autosize: true,
                maxRows: 15
            });

            this.buttons.loadText = new OO.ui.ButtonWidget({
                label: this.t('Load Text'),
                flags: ['primary', 'progressive']
            });

            this.buttons.cancelText = new OO.ui.ButtonWidget({
                label: this.t('Cancel'),
                flags: ['safe']
            });

            this.buttons.overrideText = new OO.ui.ButtonWidget({
                label: this.t('Paste source text manually'),
                framed: false,
                title: this.t('Replace the fetched source content with text you paste in (e.g., the full article from The Wikipedia Library)')
            });
            this.buttons.overrideText.$element.addClass('verifier-override-link');

            // Article report buttons
            this.buttons.verifyAll = new OO.ui.ButtonWidget({
                label: this.t('Verify All Citations'),
                flags: ['primary', 'progressive'],
                icon: 'articles'
            });

            this.buttons.stopAll = new OO.ui.ButtonWidget({
                label: this.t('Stop'),
                flags: ['destructive'],
                icon: 'cancel'
            });

            this.buttons.backToReport = new OO.ui.ButtonWidget({
                label: this.t('Back to Report'),
                flags: ['safe'],
                icon: 'arrowPrevious'
            });

            this.updateButtonVisibility();
        }
        
        appendOOUIButtons() {
            document.getElementById('verifier-close-btn-container').appendChild(this.buttons.close.$element[0]);
            document.getElementById('verifier-settings-btn-container').appendChild(this.buttons.settings.$element[0]);
            document.getElementById('verifier-provider-container').appendChild(this.buttons.providerSelect.$element[0]);
            document.getElementById('verifier-claim-scope-container').appendChild(this.buttons.claimScopeSelect.$element[0]);
            document.getElementById('verifier-severity-container').appendChild(this.buttons.severityField.$element[0]);
            document.getElementById('verifier-lead-check-container').appendChild(this.buttons.leadCheckField.$element[0]);
            document.getElementById('verifier-uncited-check-container').appendChild(this.buttons.uncitedCheckField.$element[0]);
            document.getElementById('verifier-knowledge-check-container').appendChild(this.buttons.knowledgeCheckField.$element[0]);
            document.getElementById('verifier-settings-done-container').appendChild(this.buttons.settingsDone.$element[0]);

            this.updateProviderInfo();
            this.updateButtonVisibility();
            
            // Append source input widgets
            document.getElementById('verifier-source-textarea-container').appendChild(this.sourceTextInput.$element[0]);
            document.getElementById('verifier-load-text-btn-container').appendChild(this.buttons.loadText.$element[0]);
            document.getElementById('verifier-cancel-text-btn-container').appendChild(this.buttons.cancelText.$element[0]);
            document.getElementById('verifier-source-override-container').appendChild(this.buttons.overrideText.$element[0]);
        }
        
        updateProviderInfo() {
            const infoEl = document.getElementById('verifier-provider-info');
            if (!infoEl) return;
            
            const provider = this.providers[this.currentProvider];
            infoEl.textContent = '';
            if (!provider.requiresKey) {
                if (provider.optionalKey && this.getCurrentApiKey()) {
                    infoEl.textContent = this.t('✓ Using your {name} API key', { name: provider.name });
                } else if (provider.optionalKey) {
                    infoEl.appendChild(document.createTextNode(this.t('✓ Free to use. Optional: ')));
                    const link = document.createElement('a');
                    link.href = '#';
                    link.textContent = this.t('add your {name} API key', { name: provider.name });
                    link.addEventListener('click', (e) => {
                        e.preventDefault();
                        this.setApiKey();
                    });
                    infoEl.appendChild(link);
                } else {
                    infoEl.textContent = this.t('✓ Free to use');
                }
                infoEl.className = 'free-provider';
            } else if (this.getCurrentApiKey()) {
                infoEl.textContent = this.t('API key configured for {name}', { name: provider.name });
                infoEl.className = '';
            } else {
                infoEl.textContent = this.t('API key required for {name}', { name: provider.name });
                infoEl.className = '';
            }

            // The model identity lives here rather than in the sidebar chrome:
            // nobody picks between model names day to day, but it has to stay
            // discoverable because the generated wikitext cites it.
            const model = document.createElement('div');
            model.id = 'verifier-provider-model';
            model.textContent = this.t('Model: {model}', { model: provider.model });
            infoEl.appendChild(model);
        }

        // Published accuracy, in the panel rather than in documentation, so the
        // expectation is set before the first false positive instead of after.
        // Figures come from benchmark/analysis.json (186 human-labelled rows).
        updateAccuracyNote() {
            const el = document.getElementById('verifier-accuracy-note');
            if (!el) return;
            el.textContent = '';

            const heading = document.createElement('strong');
            heading.textContent = this.t('How accurate is this?');
            const body = document.createElement('div');
            body.textContent = this.t('Measured against 186 human-labelled citations, a "not supported" flag was confirmed by a reviewer roughly two thirds of the time. Treat every verdict as a reason to read the source, not as a conclusion.');
            el.appendChild(heading);
            el.appendChild(body);
        }
        
        updateButtonVisibility() {
            const container = document.getElementById('verifier-buttons-container');
            if (!container) return;
            
            container.innerHTML = '';
            
            const hasKey = this.getCurrentApiKey();
            const requiresKey = this.providerRequiresKey();
            const optionalKey = this.providers[this.currentProvider].optionalKey;

            // The main container holds only the actions a reader takes on the
            // article. Key management moved into the settings panel, where it is
            // needed once rather than on every check.
            const keyContainer = document.getElementById('verifier-key-buttons');
            if (keyContainer) keyContainer.innerHTML = '';

            if (!requiresKey || hasKey) {
                // Provider is ready to use
                if (this.reportRunning) {
                    container.appendChild(this.buttons.stopAll.$element[0]);
                } else {
                    const hasClaimAndSource = this.activeClaim && this.activeSource;
                    this.buttons.verify.setDisabled(!hasClaimAndSource);
                    // With no claim selected there is nothing to verify, so the
                    // whole-article action stands alone rather than sitting
                    // beneath a permanently disabled button.
                    if (this.activeClaim) {
                        container.appendChild(this.buttons.verify.$element[0]);
                    }
                    container.appendChild(this.buttons.verifyAll.$element[0]);

                    if (this.hasReport && !this.reportMode) {
                        container.appendChild(this.buttons.backToReport.$element[0]);
                    }
                }

                // Key-management buttons: required-key providers always show
                // change/remove; optional-key providers show change/remove
                // when a key is stored. The "set key" affordance for the
                // optional-no-key case lives as an inline link inside
                // updateProviderInfo() so it doesn't compete with Verify.
                if (keyContainer && (requiresKey || (optionalKey && hasKey))) {
                    keyContainer.appendChild(this.buttons.changeKey.$element[0]);
                    keyContainer.appendChild(this.buttons.removeKey.$element[0]);
                }
            } else {
                // Provider needs a key. Point at settings from the main view
                // instead of putting the key form in the reader's way.
                this.buttons.verify.setDisabled(true);
                if (keyContainer) keyContainer.appendChild(this.buttons.setKey.$element[0]);
                container.appendChild(this.buttons.openSettings.$element[0]);
            }

            this.updateProviderInfo();
            this.updateAccuracyNote();
            this.updateStatusStrip();
        }
        
        createVerifierTab() {
            if (typeof mw !== 'undefined' && [0, 2, 118].includes(mw.config.get('wgNamespaceNumber'))) {
                const skin = mw.config.get('skin');
                let portletId;
                
                switch(skin) {
                    case 'vector-2022':
                        portletId = 'p-associated-pages';
                        break;
                    case 'vector':
                        portletId = 'p-cactions';
                        break;
                    case 'monobook':
                        portletId = 'p-cactions';
                        break;
                    case 'minerva':
                        portletId = 'p-tb';
                        break;
                    case 'timeless':
                        portletId = 'p-associated-pages';
                        break;
                    default:
                        portletId = 'p-namespaces';
                }
                
                try {
                    const verifierLink = mw.util.addPortletLink(
                        portletId,
                        '#',
                        this.t('Verify'),
                        't-verifier',
                        this.t('Verify claims against sources'),
                        'v',
                    );
                    
                    if (verifierLink) {
                        // The tab stays visible while the sidebar is open: a
                        // click closes it, or raises it if another tool's
                        // panel is covering it.
                        verifierLink.addEventListener('click', (e) => {
                            e.preventDefault();
                            if (this.isVisible && !this.coveringElement()) this.hideSidebar();
                            else this.showSidebar();
                        });
                        this.showFirstRunNotification();
                    }
                } catch (error) {
                    console.warn('Could not create verifier tab:', error);
                }
            }
        }
        
        showFirstRunNotification() {
            if (localStorage.getItem('verifier_first_run_done')) return;
            localStorage.setItem('verifier_first_run_done', 'true');
            mw.notify(
                $('<span>').append(
                    this.t('Source Verifier installed — click the '),
                    $('<strong>').text(this.t('Verify')),
                    this.t(' tab to get started.')
                ),
                { title: this.t('Source Verifier'), type: 'info', autoHide: true, autoHideSeconds: 8 }
            );
        }

        attachReferenceClickHandlers() {
            const references = document.querySelectorAll('.reference a');
            references.forEach(ref => {
                ref.addEventListener('click', (e) => {
                    if (!this.isVisible) return;
                    e.preventDefault();
                    e.stopPropagation();
                    this.handleReferenceClick(ref);
                });
            });
        }
        
        async handleReferenceClick(refElement) {
            let fetchId;
            try {
                // When in report mode, don't switch to single-citation view.
                // Instead, scroll to the matching report card if one exists.
                if (this.reportMode) {
                    // Looked up by result, not by position: cards can be
                    // sorted out of article order, and a group's members are
                    // rows inside one block rather than cards of their own.
                    const match = this.reportResults.find(r => r.refElement === refElement);
                    if (match) {
                        const card = this.reportCardEls.get(match);
                        if (card) {
                            this.revealReportCard(card);
                            card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            this.clearHighlights();
                            this.highlightClaim(refElement, match.claimText);
                            card.classList.add('sv-finding-flash');
                            setTimeout(() => card.classList.remove('sv-finding-flash'), 1500);
                        }
                    }
                    return;
                }
                this.clearHighlights();
                this.showSidebar();

                // Clear previous verification result and invalidate any in-flight verification
                this.clearResult();
                this.currentVerifyId++;
                
                const claim = this.extractClaimText(refElement);
                if (!claim) {
                    this.updateStatus(this.t('Could not extract claim text'), true);
                    return;
                }
                // Only the text before a citation is its claim. When that is
                // too short to be a statement (a bare name at the start of a
                // list item: "R. Sankar[9] - ..."), say so rather than check
                // it — core/claim.js no longer substitutes the whole
                // container, which dragged in text after the citation.
                if (isClaimTooShort(claim)) {
                    this.updateStatus(this.t('Skipped: the text before this citation ("{claim}") is too short to check as a claim.', { claim }), true);
                    return;
                }
                
                this.highlightClaim(refElement, claim);
                refElement.parentElement.classList.add('verifier-active');
                
                // Even a citation with no fetchable URL owns its own source.
                // Discard pending fetches and PDF reads for the previous one.
                fetchId = ++this.currentFetchId;
                this.activeSource = null;
                this.activeSourceTruncated = false;
                this.activeClaim = claim;
                this.activeCitationNumber = refElement.textContent.replace(/[\[\]]/g, '').trim() || null;
                this.activeRefElement = refElement;

                document.getElementById('verifier-claim-text').textContent = claim;
                this.renderClaimGroupIndicator(refElement);
                // Selecting a claim leaves the idle state; the claim and source
                // sections only exist on screen from here on.
                this.renderUiState();

                const refUrl = this.extractReferenceUrl(refElement);
                this.activeSourceUrl = refUrl;
                this.activeCitationText = extractReferenceText(refElement, document);
                this.updateButtonVisibility();
                
                if (!refUrl) {
                    this.showSourceTextInput();
                    this.updateStatus(this.t('No URL found in reference. Please paste the source text below.'));
                    return;
                }

                if (this.isGoogleBooksUrl(refUrl)) {
                    const message = this.t('Google Books sources cannot be fetched. Please paste the source text below.');
                    this.showSourceTextInput(false, message);
                    this.updateStatus(message);
                    return;
                }

                this.hideSourceTextInput();
                const fetching = this.t('Fetching source content...');
                document.getElementById('verifier-source-text').textContent = fetching;
                this.updateStatus(fetching);
                const pageNum = this.extractPageNumber(refElement);
                const fetchResult = await this.fetchSourceContent(refUrl, pageNum);

                if (fetchId !== this.currentFetchId) {
                    return;
                }

                if (!fetchResult.content) {
                    // A 2xx here is the proxy's own status, not the source's
                    // (the Worker's error JSON carries none), so showing it
                    // read as "HTTP 200: Source returned 429".
                    const status = fetchResult.status >= 400 ? ` (HTTP ${fetchResult.status})` : '';
                    const reason = fetchResult.error ? `: ${fetchResult.error}` : '';
                    const message = this.t('Could not fetch source{status}{reason}. Please paste the source text below.', { status, reason });
                    this.showSourceTextInput(false, message);
                    this.updateStatus(message, true);
                    return;
                }

                const sourceInfo = fetchResult.content;
                this.activeSource = sourceInfo;
                const sourceElement = document.getElementById('verifier-source-text');

                const urlMatch = sourceInfo.match(/Source URL: (https?:\/\/[^\s\n]+)/);
                const contentFetched = sourceInfo.includes('Source Content:');
                const pdfMatch = sourceInfo.match(/PDF: (\d+) pages/);
                const pageMatch = sourceInfo.match(/\(extracted page (\d+)\)/);
                const metadata = sourceInfo.split('\n\nSource Content:', 1)[0];
                this.activeSourceTruncated = metadata.includes('\nTruncated: true');

                if (urlMatch) {
                    let statusHtml;
                    if (contentFetched && pdfMatch) {
                        const pageInfo = pageMatch
                            ? this.t(' (page {page} of {total})', { page: Number(pageMatch[1]), total: Number(pdfMatch[1]) })
                            : this.t(' ({pages} pages)', { pages: Number(pdfMatch[1]) });
                        statusHtml = `<span style="color: #2e7d32;">${this.escapeHtml(this.t('✓ PDF content extracted{pageInfo}', { pageInfo }))}</span>`;
                    } else if (contentFetched) {
                        statusHtml = `<span style="color: #2e7d32;">${this.t('✓ Content fetched successfully')}</span>`;
                    } else {
                        statusHtml = `<em>${this.t('Content will be fetched by AI during verification.')}</em>`;
                    }
                    const truncationHtml = this.activeSourceTruncated
                        ? `<div class="verifier-truncation-warning">${this.t('⚠ The source is long and can only be checked partially.')}</div>`
                        : '';
                    const safeUrl = this.escapeHtml(urlMatch[1]);
                    sourceElement.innerHTML = `
                        <strong>${this.t('Source URL:')}</strong><br>
                        <a href="${safeUrl}" target="_blank" style="word-break: break-all;">${safeUrl}</a><br><br>
                        ${statusHtml}
                        ${truncationHtml}
                    `;
                } else {
                    sourceElement.textContent = sourceInfo;
                }

                this.updateButtonVisibility();
                this.refreshOverrideButton();
                this.updateStatus(this.t(contentFetched ? 'Source fetched. Ready to verify.' : 'Ready to verify claim against source'));
                
            } catch (error) {
                if (fetchId !== undefined && fetchId !== this.currentFetchId) return;
                console.error('Error handling reference click:', error);
                this.updateStatus(this.t('Error: {message}', { message: error.message }), true);
            }
        }
        
        // `message` says why a paste is needed. It defaults to "No URL found",
        // which is only true when the reference has no link at all — a failed
        // fetch or a Google Books link passes its own reason.
        showSourceTextInput(forOverride = false, message = this.t('No URL found. Please paste the source text below:')) {
            this.sourceInputForOverride = forOverride;
            document.getElementById('verifier-source-input-container').style.display = 'block';
            if (!forOverride) {
                document.getElementById('verifier-source-text').textContent = message;
            }
            this.sourceTextInput.setValue('');
            this.hideOverrideButton();
        }

        hideSourceTextInput() {
            document.getElementById('verifier-source-input-container').style.display = 'none';
            this.refreshOverrideButton();
        }

        showOverrideButton() {
            const el = document.getElementById('verifier-source-override-container');
            if (el) el.style.display = '';
        }

        hideOverrideButton() {
            const el = document.getElementById('verifier-source-override-container');
            if (el) el.style.display = 'none';
        }

        // Show the override button only when there is a loaded source to override
        // and the manual-input panel is not already open.
        refreshOverrideButton() {
            const inputOpen = document.getElementById('verifier-source-input-container').style.display === 'block';
            if (this.activeClaim && this.activeSource && !inputOpen && !this.reportMode) {
                this.showOverrideButton();
            } else {
                this.hideOverrideButton();
            }
        }

        loadManualSourceText() {
            let text = this.sourceTextInput.getValue().trim();
            if (!text) {
                this.updateStatus(this.t('Please enter some source text'), true);
                return;
            }

            // Trim overlong pastes so the request body stays under the proxy's
            // size limit; anything past the cap can only be checked partially.
            const wasTrimmed = text.length > MAX_MANUAL_SOURCE_CHARS;
            if (wasTrimmed) {
                text = text.slice(0, MAX_MANUAL_SOURCE_CHARS);
            }

            // The previous verdict was computed against whatever source content
            // is being replaced (a failed fetch, or nothing). Leaving it on
            // screen would show a stale assessment — e.g. still saying "SOURCE
            // UNAVAILABLE: only a JS-disabled notice" after a PDF upload — that
            // reads as though the override was ignored, even though activeSource
            // below is correctly updated. Clear it so the panel goes back to
            // "ready to verify" until the user re-runs it against the new text.
            this.clearResult();
            this.currentVerifyId++;
            // clearResult() also wipes the group-membership badge (it's meant
            // to be re-populated by a fresh citation selection); the claim and
            // its group haven't changed here, only the source, so restore it.
            if (this.activeRefElement) {
                this.renderClaimGroupIndicator(this.activeRefElement);
            }

            this.activeSource = `Manual source text:\n\n${text}`;
            this.activeSourceTruncated = wasTrimmed;
            const preview = `${text.substring(0, 200)}${text.length > 200 ? '...' : ''}`;
            const sourceTextEl = document.getElementById('verifier-source-text');
            sourceTextEl.textContent = '';
            const labelEl = document.createElement('strong');
            labelEl.textContent = this.t('Manual Source Text:');
            const previewEl = document.createElement('em');
            previewEl.textContent = preview;
            sourceTextEl.append(labelEl, document.createElement('br'), previewEl);
            if (wasTrimmed) {
                const warnEl = document.createElement('div');
                warnEl.className = 'verifier-truncation-warning';
                warnEl.textContent = this.t('⚠ The source is long and can only be checked partially.');
                sourceTextEl.append(warnEl);
            }
            this.sourceInputForOverride = false;
            this.hideSourceTextInput();
            this.updateButtonVisibility();
            this.updateStatus(wasTrimmed
                ? this.t('Source text loaded (trimmed to {count} characters). Ready to verify.', { count: MAX_MANUAL_SOURCE_CHARS })
                : this.t('Source text loaded. Ready to verify.'));
            // A paste supersedes any fetch or PDF read still in progress.
            this.currentFetchId++;
        }

        cancelManualSourceText() {
            this.currentFetchId++;
            const wasOverride = this.sourceInputForOverride;
            this.sourceTextInput.setValue('');
            this.sourceInputForOverride = false;
            this.hideSourceTextInput();
            if (!wasOverride) {
                this.activeSource = null;
                this.activeSourceTruncated = false;
                document.getElementById('verifier-source-text').textContent = this.t('No source loaded.');
            }
            this.updateButtonVisibility();
            this.updateStatus(this.t('Cancelled'));
        }

        // Lazily load PDF.js the first time a user picks a PDF, and cache the
        // in-flight promise so concurrent/repeat calls don't load it twice.
        // Pinned to a specific UMD build (exposes window.pdfjsLib) so a future
        // PDF.js release can't silently change extraction behavior. The CDN
        // load was verified to pass Wikipedia's CSP (script-src allows cdnjs).
        ensurePdfJs() {
            if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
            if (!this._pdfJsLoading) {
                const version = '3.11.174';
                const base = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}`;
                this._pdfJsLoading = mw.loader.getScript(`${base}/pdf.min.js`).then(() => {
                    // Parse in a Web Worker when the browser permits a
                    // cross-origin worker; if CSP blocks that, PDF.js falls back
                    // to main-thread parsing, loading this same script via
                    // script-src (the path we verified works). Either way,
                    // extraction succeeds — we just don't need to host a worker.
                    window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${base}/pdf.worker.min.js`;
                    return window.pdfjsLib;
                }).catch((err) => {
                    // Allow a later retry rather than caching the failure.
                    this._pdfJsLoading = null;
                    throw err;
                });
            }
            return this._pdfJsLoading;
        }

        // Pull the text layer out of a PDF file. Returns '' for PDFs with no
        // selectable text (e.g. scanned/image-only), which the caller surfaces
        // as a "paste the passage instead" message rather than sending blanks.
        async extractPdfText(file) {
            const fetchId = this.currentFetchId;
            const pdfjsLib = await this.ensurePdfJs();
            if (fetchId !== this.currentFetchId) return '';
            const data = new Uint8Array(await file.arrayBuffer());
            // Disable dynamic evaluation in the pinned PDF.js build (CVE-2024-4367).
            const task = pdfjsLib.getDocument({ data, isEvalSupported: false });
            try {
                const pdf = await task.promise;
                let text = '';
                for (let i = 1; i <= pdf.numPages; i++) {
                    if (fetchId !== this.currentFetchId) return '';
                    const page = await pdf.getPage(i);
                    const content = await page.getTextContent();
                    const pageText = content.items.map(item => item.str).join(' ');
                    page.cleanup();
                    text = text ? text + '\n\n' + pageText : pageText.trimStart();
                    // Keep the excess so loadManualSourceText can warn. Empty
                    // pages and trailing whitespace alone don't mean a cut.
                    if (text.length > MAX_MANUAL_SOURCE_CHARS && text.trimEnd().length > MAX_MANUAL_SOURCE_CHARS) break;
                }
                return text.trimEnd();
            } finally {
                await task.destroy();
            }
        }

        // Wire an uploaded PDF into the existing manual-source-text pipeline:
        // extract → drop into the textarea → load it as the active source. From
        // there it's indistinguishable from pasted text for verification.
        async handlePdfFileSelected(file) {
            if (!file) return;
            const looksPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
            if (!looksPdf) {
                this.updateStatus(this.t('Please choose a PDF file.'), true);
                return;
            }
            const fetchId = ++this.currentFetchId;
            this.updateStatus(this.t('Reading {name}…', { name: file.name }));
            try {
                const text = await this.extractPdfText(file);
                if (fetchId !== this.currentFetchId) return;
                if (!text) {
                    this.updateStatus(this.t('This PDF has no selectable text (it looks scanned). Please paste the relevant passage instead.'), true);
                    return;
                }
                this.sourceTextInput.setValue(text);
                this.loadManualSourceText();
                if (!this.activeSourceTruncated) {
                    this.updateStatus(this.t('Loaded text from {name}. Ready to verify.', { name: file.name }));
                }
            } catch (error) {
                if (fetchId !== this.currentFetchId) return;
                console.error('PDF extraction failed:', error);
                this.updateStatus(this.t('Could not read that PDF: {message}. Try pasting the text instead.', { message: error.message }), true);
            }
        }

        extractClaimText(refElement) {
            return extractClaimText(refElement, { scope: this.claimScope });
        }

        getCitationGroup(refElement) {
            return getCitationGroup(refElement);
        }

        extractHttpUrl(element) {
            return extractHttpUrl(element);
        }

        extractReferenceUrl(refElement) {
            return extractReferenceUrl(refElement);
        }

        extractPageNumber(refElement) {
            return extractPageNumber(refElement);
        }

        isGoogleBooksUrl(url) {
            return isGoogleBooksUrl(url);
        }

        async fetchSourceContent(url, pageNum) {
            const overrides = useToolforgeSourceFetcher() ? { workerBase: TOOLFORGE_SOURCE_FETCHER_BASE } : {};
            return fetchSourceContent(url, pageNum, overrides);
        }
        
        // Highlights the claim a citation is checked against: exactly the
        // words claimBounds() says the claim is (core/claim.js, the same span
        // extractClaimText() reads), or only its last sentence when that is
        // the claim scope. Painted with the CSS Custom Highlight API, which
        // marks text without touching the article's markup. A browser without
        // it, or a claim that can't be found in the page, gets the whole
        // paragraph highlighted, as before.
        highlightClaim(refElement, claim) {
            const bounds = claimBounds(refElement);
            const nodes = bounds ? textNodesBetween(bounds.startAfter, bounds.endBefore, bounds.root) : [];
            if (this.paintHighlight(this.textRange(nodes, claim))) return;
            this.highlightBlock(refElement.closest('p, li, td, div'));
        }

        // The same for a lead sentence: its words within its paragraph,
        // leaving out citation markers and other non-prose.
        highlightSentence(block, text) {
            const nodes = [];
            const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
                acceptNode: n => (n.parentElement && n.parentElement.closest('.reference, style, script, .noprint'))
                    ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
            });
            for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
            if (this.paintHighlight(this.textRange(nodes, text))) return;
            this.highlightBlock(block);
        }

        // A Range over `text` within `nodes`, matched with whitespace
        // collapsed (as extractClaimText() collapses it), at its last
        // occurrence, since a claim ends at its citation. With no `text`,
        // or none found, null.
        textRange(nodes, text) {
            const target = String(text || '').replace(/\s+/g, ' ').trim();
            if (!target || !nodes.length) return null;
            let flat = '';
            const at = [];
            for (const node of nodes) {
                const data = node.data;
                for (let i = 0; i < data.length; i++) {
                    if (/\s/.test(data[i])) {
                        if (flat && !flat.endsWith(' ')) { flat += ' '; at.push([node, i]); }
                    } else {
                        flat += data[i];
                        at.push([node, i]);
                    }
                }
            }
            const start = flat.lastIndexOf(target);
            if (start < 0) return null;
            const end = at[start + target.length - 1];
            const range = document.createRange();
            range.setStart(at[start][0], at[start][1]);
            range.setEnd(end[0], end[1] + 1);
            return range;
        }

        paintHighlight(range) {
            if (!range || typeof CSS === 'undefined' || !CSS.highlights || typeof Highlight !== 'function') return false;
            CSS.highlights.set('sv-claim', new Highlight(range));
            return true;
        }

        highlightBlock(block) {
            if (block && !block.classList.contains('claim-highlight')) block.classList.add('claim-highlight');
        }

        clearHighlights() {
            document.querySelectorAll('.reference.verifier-active').forEach(el => {
                el.classList.remove('verifier-active');
            });
            
            document.querySelectorAll('.claim-highlight').forEach(el => {
                el.classList.remove('claim-highlight');
            });
            if (typeof CSS !== 'undefined' && CSS.highlights) CSS.highlights.delete('sv-claim');
        }
        
        makeResizable() {
            const handle = document.getElementById('verifier-resize-handle');
            const sidebar = document.getElementById('source-verifier-sidebar');
            
            if (!handle || !sidebar) return;
            
            let isResizing = false;
            handle.addEventListener('mousedown', (e) => {
                isResizing = true;
                document.addEventListener('mousemove', handleMouseMove);
                document.addEventListener('mouseup', handleMouseUp);
                e.preventDefault();
            });
            
            const handleMouseMove = (e) => {
                if (!isResizing) return;
                
                // The handle is on the panel's inner edge, so its width is
                // the pointer's distance from the docked edge.
                const newWidth = this.dockSide === 'left' ? e.clientX : window.innerWidth - e.clientX;
                const minWidth = 300;
                const maxWidth = window.innerWidth * 0.8;
                
                if (newWidth >= minWidth && newWidth <= maxWidth) {
                    const widthPx = newWidth + 'px';
                    sidebar.style.width = widthPx;
                    this.setBodyMargin(widthPx);
                    this.sidebarWidth = widthPx;
                    localStorage.setItem('verifier_sidebar_width', widthPx);
                }
            };
            
            const handleMouseUp = () => {
                isResizing = false;
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
            };
        }
        
        showSidebar() {
            document.body.classList.remove('verifier-sidebar-hidden');
            this.setBodyMargin(this.sidebarWidth);

            this.isVisible = true;
            localStorage.setItem('verifier_sidebar_visible', 'true');
            this.bringToFront();
        }
        
        hideSidebar() {
            document.body.classList.add('verifier-sidebar-hidden');
            this.setBodyMargin('0');
            
            this.clearHighlights();
            
            this.isVisible = false;
            localStorage.setItem('verifier_sidebar_visible', 'false');
        }
        
        // The outermost element covering the middle of the open sidebar, or
        // null when the sidebar is on top. Another tool's panel docked to the
        // same edge is the usual culprit.
        coveringElement() {
            const sidebar = document.getElementById('source-verifier-sidebar');
            if (!sidebar || !this.isVisible) return null;
            const r = sidebar.getBoundingClientRect();
            let el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            if (!el || sidebar.contains(el)) return null;
            while (el.parentElement && el.parentElement !== document.body) el = el.parentElement;
            return el;
        }

        // Lift the sidebar above whatever covers it, keeping OOUI dialogs
        // (#mw-teleport-target) above the sidebar.
        bringToFront() {
            const cover = this.coveringElement();
            if (!cover) return;
            const z = Math.max((parseInt(getComputedStyle(cover).zIndex, 10) || 0) + 1, 10000);
            document.getElementById('source-verifier-sidebar').style.zIndex = z;
            const teleport = document.getElementById('mw-teleport-target');
            if (teleport) teleport.style.setProperty('z-index', String(Math.max(z + 1, 10002)), 'important');
        }

        adjustMainContent() {
            this.setBodyMargin(this.isVisible ? this.sidebarWidth : '0');
        }

        // Makes room for the panel on whichever edge it docks to (see
        // detectDockSide()).
        setBodyMargin(value) {
            const prop = this.dockSide === 'left' ? 'marginLeft' : 'marginRight';
            document.body.style[prop] = value;
        }
        
        attachEventListeners() {
            this.buttons.close.on('click', () => {
                this.hideSidebar();
            });

            this.attachSavedReportHandlers();

            // Other tools dock panels to this edge too (CNfirmed, say);
            // using ours puts it back on top.
            const sidebar = document.getElementById('source-verifier-sidebar');
            if (sidebar) sidebar.addEventListener('mousedown', () => this.bringToFront());

            // The gear toggles, so a second click backs out the way a user expects.
            this.buttons.settings.on('click', () => {
                if (this.settingsOpen) this.closeSettings();
                else this.openSettings();
            });

            this.buttons.settingsDone.on('click', () => {
                this.closeSettings();
            });

            this.buttons.openSettings.on('click', () => {
                this.openSettings();
            });

            const statusSettingsLink = document.getElementById('verifier-status-settings');
            if (statusSettingsLink) {
                statusSettingsLink.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.openSettings();
                });
            }

            // One listener opens and closes every row in the report, however
            // and whenever it was rendered (see handleFindingClick()).
            const reportView = document.getElementById('verifier-report-view');
            if (reportView) reportView.addEventListener('click', (e) => this.handleFindingClick(e));

            // The report's bar: Back to the main view (the run buttons are
            // there), Stop while a run is going, and the Copy report menu.
            const backBtn = document.getElementById('verifier-report-back');
            if (backBtn) backBtn.addEventListener('click', () => this.showSingleCitationView());
            const stopBtn = document.getElementById('verifier-report-stop');
            if (stopBtn) {
                stopBtn.addEventListener('click', () => {
                    this.reportCancelled = true;
                    this.setLeaveGuard(false);
                    stopBtn.disabled = true;
                });
            }
            const copyMenu = document.getElementById('verifier-report-copy');
            if (copyMenu) {
                copyMenu.addEventListener('click', (e) => {
                    const item = e.target.closest('[data-format]');
                    if (!item) return;
                    copyMenu.open = false;
                    this.copyReportToClipboard(item.dataset.format);
                });
                copyMenu.addEventListener('keydown', (e) => {
                    if (e.key !== 'Escape' || !copyMenu.open) return;
                    copyMenu.open = false;
                    copyMenu.querySelector('summary').focus();
                });
                document.addEventListener('click', (e) => {
                    if (copyMenu.open && !copyMenu.contains(e.target)) copyMenu.open = false;
                });
            }

            this.buttons.providerSelect.getMenu().on('select', (item) => {
                this.currentProvider = item.getData();
                localStorage.setItem('source_verifier_provider', this.currentProvider);
                this.updateButtonVisibility();
                this.updateTheme();
                this.updateStatus(this.t('Switched to {name}', { name: this.providers[this.currentProvider].name }));
            });

            this.buttons.claimScopeSelect.getMenu().on('select', (item) => {
                this.claimScope = item.getData();
                localStorage.setItem('verifier_claim_scope', this.claimScope);
            });

            this.buttons.severityToggle.on('change', (selected) => {
                this.severityEnabled = !!selected;
                localStorage.setItem('verifier_severity', this.severityEnabled ? 'on' : 'off');
            });

            this.buttons.leadCheckToggle.on('change', (selected) => {
                this.leadCheckEnabled = !!selected;
                localStorage.setItem('verifier_lead_check', this.leadCheckEnabled ? 'on' : 'off');
                this.updateButtonVisibility();
            });

            this.buttons.uncitedCheckToggle.on('change', (selected) => {
                this.uncitedCheckEnabled = !!selected;
                localStorage.setItem('verifier_uncited_check', this.uncitedCheckEnabled ? 'on' : 'off');
            });

            this.buttons.knowledgeCheckToggle.on('change', (selected) => {
                this.knowledgeCheckEnabled = !!selected;
                localStorage.setItem('verifier_knowledge_check', this.knowledgeCheckEnabled ? 'on' : 'off');
            });

            // The uncited-text check alone, kept out of the main view on
            // purpose: it is for looking at what the check reads and finds,
            // not an action most editors need.
            document.getElementById('verifier-uncited-only-link')?.addEventListener('click', (e) => {
                e.preventDefault();
                if (this.reportRunning) {
                    mw.notify(this.t('A check is already running.'), { type: 'warn', autoHide: true });
                    return;
                }
                this.closeSettings();
                this.verifyAllCitations({ uncitedOnly: true });
            });

            this.buttons.setKey.on('click', () => {
                this.setApiKey();
            });
            
            this.buttons.changeKey.on('click', () => {
                this.setApiKey();
            });
            
            this.buttons.verify.on('click', () => {
                this.verifyClaim();
            });
            
            this.buttons.removeKey.on('click', () => {
                this.removeApiKey();
            });
            
            this.buttons.loadText.on('click', () => {
                this.loadManualSourceText();
            });
            
            this.buttons.cancelText.on('click', () => {
                this.cancelManualSourceText();
            });

            const pdfInput = document.getElementById('verifier-source-pdf-input');
            if (pdfInput) {
                pdfInput.addEventListener('change', (event) => {
                    const file = event.target.files && event.target.files[0];
                    // Reset so picking the same file again still fires 'change'.
                    event.target.value = '';
                    this.handlePdfFileSelected(file);
                });
            }
            const pdfLabel = document.getElementById('verifier-source-pdf-label');
            if (pdfLabel && pdfInput) {
                // Keyboard access: Enter/Space on the styled label opens the picker.
                pdfLabel.addEventListener('keydown', (event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        pdfInput.click();
                    }
                });
            }

            this.buttons.overrideText.on('click', () => {
                this.showSourceTextInput(true);
                this.updateStatus(this.t('Paste replacement source text below, then click Load Text.'));
            });

            this.buttons.verifyAll.on('click', () => {
                this.verifyAllCitations();
            });

            this.buttons.stopAll.on('click', () => {
                this.reportCancelled = true;
                this.setLeaveGuard(false);
            });

            this.buttons.backToReport.on('click', () => {
                this.showReportView();
            });
        }
        
        updateTheme() {
            const color = this.getCurrentColor();
            // Remove old styles and re-create to pick up new provider color in dark theme
            const oldStyle = document.querySelector('style[data-verifier-theme]');
            if (oldStyle) oldStyle.remove();
            // Re-create styles with updated color references
            const existingStyles = document.head.querySelectorAll('style');
            existingStyles.forEach(s => {
                if (s.textContent.includes('#source-verifier-sidebar')) s.remove();
            });
            this.createStyles();
        }
        
        setApiKey() {
            const provider = this.providers[this.currentProvider];

            if (!provider.requiresKey && !provider.optionalKey) {
                this.updateStatus(this.t('This provider does not require an API key.'));
                return;
            }
            
            const dialog = new OO.ui.MessageDialog();
            
            const textInput = new OO.ui.TextInputWidget({
                placeholder: this.t('Enter your {name} API Key...', { name: provider.name }),
                type: 'password',
                value: (provider.storageKey ? localStorage.getItem(provider.storageKey) : '') || ''
            });
            
            const windowManager = new OO.ui.WindowManager();
            // Append to #mw-teleport-target (lifted above the sidebar by our
            // CSS) so the dialog renders on top when the sidebar overlaps it.
            // Fall back to body if the teleport target is unavailable.
            const dialogHost = document.getElementById('mw-teleport-target') || document.body;
            dialogHost.appendChild(windowManager.$element[0]);
            windowManager.addWindows([dialog]);
            
            windowManager.openWindow(dialog, {
                title: this.t('Set {name} API Key', { name: provider.name }),
                message: $('<div>').append(
                    $('<p>').text(this.t('Enter your {name} API Key to enable source verification:', { name: provider.name })),
                    textInput.$element
                ),
                actions: [
                    {
                        action: 'save',
                        label: this.t('Save'),
                        flags: ['primary', 'progressive']
                    },
                    {
                        action: 'cancel',
                        label: this.t('Cancel'),
                        flags: ['safe']
                    }
                ]
            }).closed.then((data) => {
                if (data && data.action === 'save') {
                    const key = textInput.getValue().trim();
                    if (key) {
                        this.setCurrentApiKey(key);
                        this.updateButtonVisibility();
                        this.updateStatus(this.t('API key set successfully!'));
                        
                        if (this.activeClaim && this.activeSource) {
                            this.updateButtonVisibility();
                        }
                    }
                }
                windowManager.destroy();
            });
        }
        
        removeApiKey() {
            const provider = this.providers[this.currentProvider];
            if (!provider.requiresKey && !provider.optionalKey) {
                this.updateStatus(this.t('This provider does not use a stored API key.'));
                return;
            }
            
            OO.ui.confirm(this.t('Are you sure you want to remove the stored API key?')).done((confirmed) => {
                if (confirmed) {
                    this.removeCurrentApiKey();
                    this.updateButtonVisibility();
                    this.updateStatus(this.t('API key removed successfully!'));
                }
            });
        }
        
        updateStatus(message, isError = false) {
            if (isError) {
                console.error('Verifier Error:', message);
            } else {
                console.log('Verifier Status:', message);
            }
        }
        
        // ========================================
        // CENTRALIZED PROMPT GENERATION
        // ========================================
        
        /**
         * Generates the system prompt for verification
         * @returns {string} The system prompt
         */
        generateSystemPrompt() {
            return generateSystemPrompt();
        }
        
        generateUserPrompt(claim, sourceInfo, details) {
            return generateUserPrompt(claim, sourceInfo, details);
        }

        // Ask the model to write its free-text explanation in the article's
        // language, so the "comments" shown next to each verdict aren't stuck
        // in English on a non-English wiki. Two cases:
        //  - A fully-localized UI (fr, es): name the language explicitly, using
        //    the same curated name shown to editors elsewhere.
        //  - Any other non-English wiki: a generic "match the source" directive,
        //    so this isn't gated on having a full sidebar translation table.
        // The verdict and reason_type values are parsed programmatically, so
        // they must stay in the English enum; the directive is appended (not
        // spliced) to leave the benchmark-tuned few-shot prompt in
        // core/prompts.js untouched. English wikis get the prompt verbatim.
        //
        // core/prompts.js's withCommentLanguage() does the identical thing for
        // the batch pipeline (service/verifier.js) — kept as a second copy
        // rather than a shared call, since this method closes over `this.lang`
        // / `this.articleLangCode` (instance state the batch pipeline doesn't
        // have) while PROMPT_LANGUAGES itself now lives in core/i18n.js.
        // tests/prompts.test.js's cross-check test pins the two to produce
        // identical output so a change to one that isn't mirrored in the
        // other fails the suite.
        localizeSystemPrompt(prompt) {
            const language = PROMPT_LANGUAGES[this.lang];
            const languageInstruction = language
                ? `Write the "comments" field in ${language}.`
                : 'Write the "comments" field in the same language as the claim and source text above, not in English.';
            if (!language && (!this.articleLangCode || this.articleLangCode === 'en')) return prompt;
            return prompt + `\n\nLANGUAGE: ${languageInstruction} `
                + 'The "source_quote" field is an exception: it must stay in the source\'s own language, copied verbatim. Never translate it — it is checked against the source text character for character. '
                + 'You may quote the source verbatim in its original language, but write your own explanation in that language. '
                + 'Keep the "verdict" and "reason_type" values exactly as specified above, in English '
                + '(SUPPORTED, PARTIALLY SUPPORTED, NOT SUPPORTED, SOURCE UNAVAILABLE, contradiction, omission).';
        }

        // Mints the check id, fires the log, and hands the id back so the
        // caller can stash it on the result it just built. Every verdict the
        // user can see gets one — including the ones that never reached an
        // LLM — so the feedback controls are uniformly available.
        //
        // `parsed` is the verdict object ({ verdict, support_score, comments,
        // reason_type }); `context` overrides the active-citation fields for
        // the batch paths, which verify citations other than the selected one.
        //
        // `context.sourceInfo` is the source text the model was shown. Passing
        // it lets the log record the quote together with the outcome of
        // checking it — the pairing is the point, since a quote is only
        // interpretable next to whether it was found. Omit it where there was
        // no source at all (a failed fetch), and the row logs an empty quote.
        logVerification(parsed, context = {}) {
            const checkId = newCheckId();
            const provider = this.providers[this.currentProvider] || {};
            // `in` rather than ??: the collective path passes sourceUrl: null
            // deliberately (several sources, no single one to name), and that
            // must not fall back to the sidebar's active citation.
            const fromContext = (key, fallback) => (key in context ? context[key] : fallback);
            const quoteView = this.buildQuoteView(parsed, context.sourceInfo);
            logVerification(buildLogPayload({
                checkId,
                kind: context.kind,
                articleUrl: window.location.href,
                articleTitle: typeof mw !== 'undefined' ? mw.config.get('wgTitle') : document.title,
                revisionId: this.getArticleRevisionId(),
                citationNumber: fromContext('citationNumber', this.activeCitationNumber),
                sourceUrl: fromContext('sourceUrl', this.activeSourceUrl),
                provider: this.currentProvider,
                model: provider.model || null,
                verdict: parsed?.verdict,
                supportScore: parsed?.support_score,
                reasonType: parsed?.reason_type ?? null,
                claimText: fromContext('claimText', this.activeClaim),
                comments: parsed?.comments,
                sourceQuote: quoteView.quote,
                quoteStatus: quoteView.status,
            }));
            return checkId;
        }

        async verifyClaim() {
            const requiresKey = this.providerRequiresKey();
            const hasKey = !!this.getCurrentApiKey();
            
            // Only require a browser key for providers that need it
            if ((requiresKey && !hasKey) || !this.activeClaim || !this.activeSource) {
                this.updateStatus(this.t('Missing API key (for this provider), claim, or source content'), true);
                return;
            }
            
            const verifyId = ++this.currentVerifyId;
            try {
                this.buttons.verify.setDisabled(true);
                this.buttons.verify.setLabel(this.t('Verifying...'));
                this.buttons.verify.setIcon('clock');
                this.updateStatus(this.t('Verifying claim against source...'));

                const apiResult = await this.callProviderAPI(this.activeClaim, this.activeSource, {
                    citation: this.activeCitationText,
                    sourceUrl: this.activeSourceUrl,
                });
                const result = apiResult.text;

                if (verifyId !== this.currentVerifyId) {
                    return;
                }

                this.updateStatus(this.t('Verification complete!'));
                this.displayResult(result);

                // Fire-and-forget logging. Runs before displayResult() rather
                // than after it: the feedback controls displayResult() renders
                // are keyed on the check id minted here, and an unparseable
                // response yields no id (and so no controls) by design.
                this.activeCheckId = null;
                try {
                    const jsonMatch = result.match(/```(?:json)?\s*([\s\S]*?)\s*```/) ||
                                     [null, result.match(/\{[\s\S]*\}/)?.[0]];
                    const parsed = JSON.parse(jsonMatch[1]);
                    this.activeCheckId = this.logVerification(parsed, { sourceInfo: this.activeSource });
                } catch (e) {}

                this.displayResult(result);

                // A lead citation's partial or omission verdict says only
                // that its source doesn't cover the whole claim, which in the
                // lead the body may. Shown, with a note, and not ranked.
                const parsedVerdict = this.parseVerificationResult(result);
                const leadDemoted = this.isDemotedLeadVerdict(this.activeRefElement, parsedVerdict.verdict, parsedVerdict.reason_type);
                const leadNoteEl = document.getElementById('verifier-lead-note');
                if (leadNoteEl) {
                    leadNoteEl.textContent = leadDemoted
                        ? this.t('This citation is in the lead, where a statement can be supported by the article body instead of its own citation. This verdict may only mean the source backs part of the sentence. Verify All Citations also checks the lead against the body.')
                        : '';
                }

                // Not awaited: the verdict is the answer, and the Verify
                // button shouldn't stay busy for a refinement of it.
                if (this.severityEnabled && !leadDemoted) {
                    if (needsSeverity(parsedVerdict)) this.showSingleSeverity(parsedVerdict, verifyId);
                }

            } catch (error) {
                if (verifyId !== this.currentVerifyId) {
                    return;
                }
                console.error('Verification error:', error);
                this.updateStatus(this.t('Error: {message}', { message: error.message }), true);
                document.getElementById('verifier-verdict').textContent = this.t('ERROR');
                document.getElementById('verifier-verdict').className = 'source-unavailable';
                document.getElementById('verifier-comments').textContent = error.message;
                // The results section is only on screen when there is something
                // to show, and a failure counts — without this the error would
                // be written into a hidden element.
                this.hasResult = true;
                this.renderUiState();
            } finally {
                if (verifyId === this.currentVerifyId) {
                    this.buttons.verify.setLabel(this.t('Verify Claim'));
                    this.buttons.verify.setIcon('check');
                    this.updateButtonVisibility();
                }
            }
        }
        
        async callPublicAIAPI(claim, sourceInfo) {
            return callPublicAIAPI({ model: this.providers.publicai.model, systemPrompt: this.localizeSystemPrompt(generateSystemPrompt()), userContent: generateUserPrompt(claim, sourceInfo) });
        }
        
        async callClaudeAPI(claim, sourceInfo) {
            return callClaudeAPI({ apiKey: this.getCurrentApiKey(), model: this.providers.claude.model, systemPrompt: this.localizeSystemPrompt(generateSystemPrompt()), userContent: generateUserPrompt(claim, sourceInfo) });
        }
        
        async callGeminiAPI(claim, sourceInfo) {
            return callGeminiAPI({ apiKey: this.getCurrentApiKey(), model: this.providers.gemini.model, systemPrompt: this.localizeSystemPrompt(generateSystemPrompt()), userContent: generateUserPrompt(claim, sourceInfo) });
        }
        
        async callOpenAIAPI(claim, sourceInfo) {
            return callOpenAIAPI({ apiKey: this.getCurrentApiKey(), model: this.providers.openai.model, systemPrompt: this.localizeSystemPrompt(generateSystemPrompt()), userContent: generateUserPrompt(claim, sourceInfo) });
        }
        
	parseVerificationResult(response) {
	    return parseVerificationResult(response);
	}

        // ========================================
        // SOURCE QUOTE (evidence) METHODS
        // ========================================

        // Checks the model's source_quote against the source text it was
        // actually shown. Returns the shape the renderers read:
        // { quote, verified, status }.
        //
        // sourceInfo is the raw "Source URL: ...\n\nSource Content:\n..."
        // blob (or the assembled multi-source text for a group); it is
        // unwrapped here so the comparison sees exactly the body the model saw.
        buildQuoteView(parsed, sourceInfo) {
            // Accepts both shapes that carry a quote: a freshly parsed LLM
            // response (`source_quote`) and a stored report result
            // (`sourceQuote`). The logging path is handed whichever of the two
            // the call site happens to hold.
            const quote = (parsed && (parsed.source_quote ?? parsed.sourceQuote)) || '';
            const sourceText = sourceInfo ? extractSourceText(sourceInfo) : '';
            const check = verifyQuote(sourceText, quote);
            return {
                // `quote` is what the model said, kept for the log. `display`
                // is the part of it actually found in the source, and only for
                // a verdict a passage can decide (displayedQuote()): an
                // omission's quote is logged but never shown.
                quote,
                display: displayedQuote(check, parsed && parsed.verdict,
                    parsed && (parsed.reason_type ?? parsed.reasonType)),
                verified: check.verified,
                status: check.status,
            };
        }

        // Report results carry the already-computed verification, so the
        // renderers don't re-check (and don't need the source text again).
        quoteViewOf(result) {
            if (!result || !result.sourceQuote) return null;
            return {
                quote: result.sourceQuote,
                display: result.quoteDisplay || '',
                verified: !!result.quoteVerified,
                status: result.quoteStatus,
            };
        }

        // Renders the evidence block: the part of the model's quote that was
        // located in the source, or nothing.
        //
        // Nothing is deliberate. An unlocatable quote used to draw a warning
        // here, but that warning implied the verdict was less trustworthy — a
        // claim there is no evidence for. A model that paraphrases instead of
        // copying may still be judging correctly, and steering an editor away
        // from a correct verdict is a real cost paid against a speculative
        // benefit. quote_status is still logged on every row, so "does an
        // unverified quote predict a worse verdict?" stays answerable; if the
        // benchmark answers yes, the warning will have earned its place.
        quoteHtml(view) {
            if (!view || !view.display) return '';
            // Every character of `display` was found in the source. A partial
            // match shows its surviving fragments ellipsis-joined, which reads
            // as the ordinary elision it is.
            return `<div class="sv-quote">`
                + `<span class="sv-quote-label">${this.escapeHtml(this.t('From the source'))}</span>`
                + `<div class="sv-quote-text">“${this.escapeHtml(view.display)}”</div>`
                + `</div>`;
        }

	displayResult(response) {
	    const verdictEl = document.getElementById('verifier-verdict');
	    const commentsEl = document.getElementById('verifier-comments');
	    const quoteEl = document.getElementById('verifier-quote');

	    const result = this.parseVerificationResult(response);
	    const quoteView = this.buildQuoteView(result, this.activeSource);

	    verdictEl.textContent = this.t(result.verdict);
	    verdictEl.className = '';

	    if (result.verdict === 'SUPPORTED') {
	        verdictEl.classList.add('supported');
	    } else if (result.verdict === 'PARTIALLY SUPPORTED') {
	        verdictEl.classList.add('partially-supported');
	    } else if (result.verdict === 'NOT SUPPORTED') {
	        verdictEl.classList.add('not-supported');
	    } else if (result.verdict === 'SOURCE UNAVAILABLE' || result.verdict === 'PARSE_ERROR') {
	        verdictEl.classList.add('source-unavailable');
	    }

	    const existingTag = document.getElementById('verifier-reason-type');
	    if (existingTag) existingTag.remove();
	    if (result.verdict === 'NOT SUPPORTED' && result.reason_type) {
	        const tag = document.createElement('span');
	        tag.id = 'verifier-reason-type';
	        tag.className = `reason-type-tag reason-type-${result.reason_type}`;
	        tag.textContent = this.reasonTypeLabel(result.reason_type);
	        verdictEl.after(tag);
	    }

	    if (quoteEl) {
	        quoteEl.innerHTML = this.quoteHtml(quoteView);
	    }

	    commentsEl.textContent = result.comments;

	    const severityEl = document.getElementById('verifier-severity');
	    if (severityEl) severityEl.innerHTML = '';

	    const nextEl = document.getElementById('verifier-verdict-next');
	    if (nextEl) {
	        const next = this.nextStepFor(result.verdict);
	        nextEl.textContent = next;
	        nextEl.style.display = next ? '' : 'none';
	    }

	    this.hasResult = true;
	    this.renderUiState();

	    console.log('[Verifier] Verdict for action button:', JSON.stringify(result.verdict));
	    this.showActionButton(result.verdict, result.comments);
	}
        
        // ========================================
        // ARTICLE REPORT METHODS
        // ========================================

        collectAllCitations() {
            // Scope to the skin's content container: .reference a targets inline
            // <sup class="reference"> links only — each is a unique DOM element.
            // Footnote backlinks use .mw-cite-backlink, not .reference, so no
            // dedup is needed. The batch runner passes a Parsoid document as the
            // root instead; see core/citations.js.
            return collectCitations(document.getElementById('mw-content-text'), { claimScope: this.claimScope });
        }

        attachGroupMetadata(citations) {
            return attachGroupMetadata(citations);
        }

        showReportView() {
            this.reportMode = true;
            this.settingsOpen = false;
            this.renderUiState();
            this.updateButtonVisibility();
        }

        showSingleCitationView() {
            this.reportMode = false;
            this.settingsOpen = false;
            this.renderUiState();
            this.refreshOverrideButton();
            this.updateButtonVisibility();
            this.renderSavedReports();
        }

        // While a run is going, the report's bar says what it is doing and
        // how far along it is. A finished run says nothing here: what it
        // found is in the sections below, and totals are shown once.
        updateReportProgress(current, total, phase, startTime) {
            const phaseEl = document.getElementById('verifier-report-phase');
            const fillEl = document.querySelector('#verifier-report-progress .verifier-progress-fill');
            if (!phaseEl || !fillEl) return;
            const pct = total > 0 ? Math.round((current / total) * 100) : 0;
            let etaStr = '';
            if (current > 0 && current < total) {
                const remaining = ((Date.now() - startTime) / current) * (total - current);
                etaStr = this.t(' · ~{duration} remaining', { duration: this.formatDuration(remaining) });
            }
            phaseEl.textContent = `${phase} (${this.formatNumber(current)}/${this.formatNumber(total)})${etaStr}`;
            fillEl.style.width = `${pct}%`;
        }

        // Which of the bar's controls show: Stop and the status line while a
        // run is going, Back and Copy report once it is over.
        renderReportBar() {
            const view = document.getElementById('verifier-report-view');
            if (!view) return;
            view.classList.toggle('sv-running', Boolean(this.reportRunning));
            const stop = document.getElementById('verifier-report-stop');
            if (stop) stop.disabled = Boolean(this.reportCancelled);
            const copy = document.getElementById('verifier-report-copy');
            if (copy) copy.open = false;
        }

        formatDuration(ms) {
            const s = Math.round(ms / 1000);
            if (s < 60) return this.t('{s}s', { s });
            return this.t('{m}m {s}s', { m: Math.floor(s / 60), s: s % 60 });
        }

        loadReportFilters() {
            // Filter keys match CSS verdict classes: supported, partial, not-supported, unavailable, error, skipped
            // By default, hide 'supported' since those citations are usually not actionable.
            const defaults = { supported: true, partial: false, 'not-supported': false, unavailable: false, error: false, skipped: false };
            try {
                const stored = localStorage.getItem('verifier_report_filters');
                if (!stored) return defaults;
                const parsed = JSON.parse(stored);
                return { ...defaults, ...parsed };
            } catch (e) {
                return defaults;
            }
        }

        saveReportFilters() {
            try {
                localStorage.setItem('verifier_report_filters', JSON.stringify(this.reportFilters));
            } catch (e) {}
        }

        toggleReportFilter(verdictClass) {
            this.reportFilters[verdictClass] = !this.reportFilters[verdictClass];
            this.saveReportFilters();
            this.applyReportFilters();
            this.renderReportSummary();
        }

        applyReportFilters() {
            const resultsEl = document.getElementById('verifier-report-results');
            if (!resultsEl) return;
            const classes = ['supported', 'partial', 'not-supported', 'unavailable', 'error', 'skipped'];
            // Solo .verifier-report-card visibility is still driven by these
            // CSS-only filter-hide-* classes (see #verifier-report-results
            // CSS rules in createStyles).
            for (const cls of classes) {
                resultsEl.classList.toggle(`filter-hide-${cls}`, !!this.reportFilters[cls]);
            }

            // Group blocks are filtered by their COLLECTIVE verdict (the one
            // shown in the filter pills), not by the individual per-source
            // rows. Inside a visible group every row stays visible regardless
            // of its verdict — the rows are debug detail.
            //
            // Two group states have no collective verdict to filter on, and
            // they are not the same:
            //
            //  - Pending: the collective check hasn't run yet. getReportUnits()
            //    contributes nothing for the group, so the pills don't count it
            //    either. Stays visible; resolves when the check completes.
            //  - Skipped: verifyGroupCollective() bailed because at most one
            //    source was readable (fetched, and not judged unavailable by
            //    its own check), so a combined verdict would just
            //    restate the single per-source one. getReportUnits() then falls
            //    back to counting each MEMBER as its own unit — so the pills do
            //    count these, and the block has to honour the filters the same
            //    way, or the summary claims citations are hidden while they are
            //    still on screen. Hide it once every member's verdict is
            //    filtered off.
            const groups = resultsEl.querySelectorAll('.verifier-report-group');
            groups.forEach(groupEl => {
                const collectiveVerdict = groupEl.dataset.collectiveVerdict;
                let hidden;
                if (collectiveVerdict) {
                    hidden = !!this.reportFilters[collectiveVerdict];
                } else if (groupEl.dataset.collectiveSkipped === 'true') {
                    const rows = groupEl.querySelectorAll('.verifier-report-group-row');
                    hidden = rows.length > 0 && Array.from(rows).every(row => {
                        const cls = classes.find(c => row.classList.contains(`verdict-${c}`));
                        return cls && !!this.reportFilters[cls];
                    });
                } else {
                    hidden = false;
                }
                groupEl.style.display = hidden ? 'none' : '';
            });

            // Show an empty-state hint when every rendered solo card and
            // every group block is hidden by filters.
            let emptyEl = resultsEl.querySelector('.verifier-filter-empty');
            const soloCards = resultsEl.querySelectorAll('.verifier-report-card');
            const hasVisibleSolo = Array.from(soloCards).some(c => {
                const verdictClass = classes.find(cls => c.classList.contains(`verdict-${cls}`));
                return verdictClass && !this.reportFilters[verdictClass];
            });
            const hasVisibleGroup = Array.from(groups).some(g => g.style.display !== 'none');
            const total = soloCards.length + groups.length;
            if (total > 0 && !hasVisibleSolo && !hasVisibleGroup) {
                if (!emptyEl) {
                    emptyEl = document.createElement('div');
                    emptyEl.className = 'verifier-filter-empty';
                    emptyEl.textContent = this.t('All citations are hidden by the current filters. Click a filter above to show them.');
                    resultsEl.appendChild(emptyEl);
                }
            } else if (emptyEl) {
                emptyEl.remove();
            }
        }

        renderReportSummary() {
            const summaryEl = document.getElementById('verifier-report-summary');
            if (!summaryEl) return;
            this.renderReportMeta();
            const statusEl = document.querySelector('#verifier-report-citations > summary .sv-section-status');
            const noteEl = document.getElementById('verifier-report-hidden-note');
            // A report of one check alone (the lead's, or the uncited text's)
            // has no citations to count.
            if (this.reportLeadOnly || this.reportUncitedOnly) {
                summaryEl.innerHTML = '';
                if (noteEl) noteEl.textContent = '';
                return;
            }

            // Counts/pills are driven by the per-claim units: one verdict per
            // adjacent group (its collective verdict) plus one per solo
            // citation. The individual per-source rows shown inside group
            // blocks are debug detail and don't feed the pills.
            const units = this.getCountedReportUnits();
            const counts = { supported: 0, partial: 0, 'not-supported': 0, unavailable: 0, error: 0, skipped: 0 };
            for (const u of units) {
                if (u.verdict === 'SUPPORTED') counts.supported++;
                else if (u.verdict === 'PARTIALLY SUPPORTED') counts.partial++;
                else if (u.verdict === 'NOT SUPPORTED') counts['not-supported']++;
                else if (u.verdict === 'SOURCE UNAVAILABLE') counts.unavailable++;
                else if (u.verdict === SKIPPED_VERDICT) counts.skipped++;
                else counts.error++;
            }
            const total = units.length;

            const segHtml = (count, cls) => (count > 0 && total > 0) ? `<div class="${cls}" style="width:${(count/total)*100}%"></div>` : '';

            // A chip is the legend for its colour, the count for its verdict
            // and the filter for its rows. Off, its dot is hollow.
            const chip = (key, count, label) => {
                if (count <= 0) return '';
                const hidden = !!this.reportFilters[key];
                const localizedLabel = this.t(label);
                const titleText = hidden
                    ? this.t('Show {label} citations', { label: localizedLabel })
                    : this.t('Hide {label} citations', { label: localizedLabel });
                return `<button type="button"
                    class="sv-chip verifier-filter-chip${hidden ? ' verifier-chip-off' : ''}"
                    data-filter="${key}"
                    title="${this.escapeHtml(titleText)}"
                    aria-pressed="${hidden ? 'false' : 'true'}">
                    <span class="sv-dot sv-dot-${key}"></span>${this.formatNumber(count)} ${this.escapeHtml(localizedLabel)}
                </button>`;
            };

            const hiddenCount =
                (this.reportFilters.supported ? counts.supported : 0) +
                (this.reportFilters.partial ? counts.partial : 0) +
                (this.reportFilters['not-supported'] ? counts['not-supported'] : 0) +
                (this.reportFilters.unavailable ? counts.unavailable : 0) +
                (this.reportFilters.error ? counts.error : 0) +
                (this.reportFilters.skipped ? counts.skipped : 0);

            // Each unit is one claim; a group unit covers groupSize citations.
            const citationCount = units.reduce((n, u) => n + (u.groupSize || 1), 0);
            const claimsLabel = citationCount === total
                ? this.t(total === 1 ? '{count} citation checked' : '{count} citations checked', { count: total })
                : this.t(total === 1 ? '{citations} citations across {claims} claim' : '{citations} citations across {claims} claims', { citations: citationCount, claims: total });
            // The section's one line of totals. A stopped run says where it
            // stopped; set-aside lead citations are counted in the lead's
            // section, and hidden rows at the end of the list.
            if (statusEl) {
                statusEl.textContent = this.reportStopped
                    ? this.t(this.reportStopped.total === 1 ? 'Cancelled after {done} of {total} citation' : 'Cancelled after {done} of {total} citations', this.reportStopped)
                    : (total === 0 ? '' : claimsLabel);
            }
            // (With every row hidden, the list's own empty message says so.)
            if (noteEl) noteEl.textContent = hiddenCount > 0 && hiddenCount < total ? this.t('{count} hidden by filter', { count: hiddenCount }) : '';

            summaryEl.innerHTML = total === 0 ? '' : `
                <div class="verifier-summary-bar">
                    ${segHtml(counts.supported, 'seg-supported')}
                    ${segHtml(counts.partial, 'seg-partial')}
                    ${segHtml(counts['not-supported'], 'seg-not-supported')}
                    ${segHtml(counts.unavailable, 'seg-unavailable')}
                    ${segHtml(counts.error, 'seg-error')}
                    ${segHtml(counts.skipped, 'seg-skipped')}
                </div>
                <div class="sv-chips">
                    ${chip('supported', counts.supported, 'supported')}
                    ${chip('partial', counts.partial, 'partial')}
                    ${chip('not-supported', counts['not-supported'], 'not supported')}
                    ${chip('unavailable', counts.unavailable, 'unavailable')}
                    ${chip('error', counts.error, 'errors')}
                    ${chip('skipped', counts.skipped, 'skipped')}
                </div>
                ${this.reportSeverity || this.reportKnowledge ? this.reportSortHtml() : ''}
            `;

            summaryEl.querySelectorAll('.verifier-filter-chip').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.toggleReportFilter(btn.dataset.filter);
                });
            });
            summaryEl.querySelectorAll('.verifier-sort-option').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.setReportSort(btn.dataset.sort);
                });
            });
        }

        // The run's own facts, at the foot of the report: the revision
        // checked, what it cost, how long it took.
        renderReportMeta() {
            const metaEl = document.getElementById('verifier-report-meta');
            if (!metaEl) return;
            const revision = this.reportRevisionId
                ? `${this.t('Revision: ')}<a href="${this.escapeHtml(this.getRevisionPermalinkUrl(this.reportRevisionId) || '#')}" target="_blank" rel="noopener">${this.reportRevisionId}</a>`
                : '';
            const tokens = this.reportTokenUsage.input + this.reportTokenUsage.output > 0
                ? this.escapeHtml(this.t(' · {input} input + {output} output tokens', { input: this.reportTokenUsage.input, output: this.reportTokenUsage.output }).replace(/^ · /, ''))
                : '';
            const took = !this.reportRunning && this.reportDurationMs ? this.escapeHtml(this.formatDuration(this.reportDurationMs)) : '';
            metaEl.innerHTML = [revision, tokens, took].filter(Boolean).join(' · ');
        }

        // The reason_type enum itself stays English — it is parsed
        // programmatically and round-trips to the dataset — but the tag shown
        // next to a "not supported" verdict is UI text, so it gets translated.
        reasonTypeLabel(reasonType) {
            return reasonType === 'contradiction' ? this.t('Contradiction') : this.t('Omission');
        }

        verdictClassFor(verdict) {
            switch (verdict) {
                case 'SUPPORTED': return { cls: 'supported', label: this.t('Supported') };
                case 'PARTIALLY SUPPORTED': return { cls: 'partial', label: this.t('Partial') };
                case 'NOT SUPPORTED': return { cls: 'not-supported', label: this.t('Not Supported') };
                case 'SOURCE UNAVAILABLE': return { cls: 'unavailable', label: this.t('Unavailable') };
                case SKIPPED_VERDICT: return { cls: 'skipped', label: this.t('Skipped') };
                default: return { cls: 'error', label: this.t(verdict) };
            }
        }

        // Opening a row shows its citation in the article, with the claim
        // highlighted; closing it leaves the article where it is.
        attachRefScrollHandler(el, refElement, claimText) {
            if (!refElement) return;
            el.addEventListener('click', (e) => {
                if (!this.isFindingSummaryClick(el, e) || el.classList.contains('sv-expanded')) return;
                this.showClaimInArticle(refElement, claimText);
            });
        }

        showClaimInArticle(refElement, claimText) {
            refElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            this.clearHighlights();
            const parentRef = refElement.closest('.reference');
            if (parentRef) parentRef.classList.add('verifier-active');
            if (claimText) this.highlightClaim(refElement, claimText);
        }

        renderReportCard(result, index) {
            const resultsEl = document.getElementById('verifier-report-results');
            if (!resultsEl) return;

            // Solo citation: render the original card layout unchanged.
            if (!result.groupSize || result.groupSize <= 1) {
                const card = this.buildSoloCard(result);
                card.dataset.docOrder = String(this.reportDocOrder++);
                this.reportCardEls.set(result, card);
                // A set-aside lead citation goes in the lead section, outside
                // the filters and the sort (renderReportLead()).
                const demotedCards = result.leadDemoted ? this.leadDemotedCards() : null;
                if (demotedCards) {
                    demotedCards.appendChild(card);
                    this.renderReportLead();
                    return;
                }
                resultsEl.insertBefore(card, resultsEl.querySelector('.verifier-filter-empty'));
                return;
            }

            // Group of >1: the first citation in the group creates a group
            // container; every subsequent citation appends a row into the
            // existing container located by data-group-id.
            let groupEl = resultsEl.querySelector(`.verifier-report-group[data-group-id="${CSS.escape(result.groupId)}"]`);
            if (!groupEl) {
                groupEl = this.buildGroupBlock(result);
                groupEl.dataset.docOrder = String(this.reportDocOrder++);
                resultsEl.insertBefore(groupEl, resultsEl.querySelector('.verifier-filter-empty'));
            }
            const rowsEl = groupEl.querySelector('.verifier-report-group-rows');
            const row = this.buildGroupRow(result);
            this.reportCardEls.set(result, row);
            rowsEl.appendChild(row);
        }

        buildSoloCard(result) {
            const { cls: verdictClass } = this.verdictClassFor(result.verdict);
            const row = this.findingElement({
                classes: `verifier-report-card verdict-${verdictClass}`,
                ref: this.citationRefHtml(result),
                verdictHtml: this.verdictHeadHtml(result),
                claim: result.claimText,
                comment: result.comments,
                details: this.quoteHtml(this.quoteViewOf(result))
                    + this.truncationNoteHtml(result, this.t('⚠ Source is long, only partially checked.')),
            });
            const actionable = result.verdict === 'NOT SUPPORTED' || result.verdict === 'PARTIALLY SUPPORTED' || result.verdict === 'SOURCE UNAVAILABLE';
            this.appendFindingLinks(row, { editRef: actionable ? result.refElement : null, url: result.url });
            this.appendFindingFeedback(row, result);
            this.attachRefScrollHandler(row, result.refElement, result.claimText);
            return row;
        }

        // A group of adjacent citations sharing one claim is one row: its
        // head carries the combined verdict once that check is done, and its
        // details hold that verdict's evidence and the group's sources, each
        // a row of its own.
        buildGroupBlock(firstResult) {
            const numbers = (firstResult.groupCitationNumbers || []).map(n => `[${n}]`).join('');
            const groupEl = this.findingElement({
                classes: 'verifier-report-group',
                // Its numbers say it is a group; its details list the sources.
                ref: `<span class="sv-finding-ref">${this.escapeHtml(numbers)}</span>`,
                verdictHtml: this.findingTagHtml(this.t('Checking combined sources…'), 'sv-finding-pending'),
                claim: firstResult.claimText,
                details: `<div class="verifier-report-group-collective"></div>`,
                detailsAfter: `<div class="verifier-report-group-rows sv-rows"></div>`,
            });
            groupEl.dataset.groupId = firstResult.groupId;
            // One "Edit section" for the group: its members are in one
            // section by definition.
            this.appendFindingLinks(groupEl, { editRef: firstResult.refElement });
            this.attachRefScrollHandler(groupEl, firstResult.refElement, firstResult.claimText);
            return groupEl;
        }

        // Fills in a group row's combined verdict, and tags the row with
        // data-collective-verdict so the filters can show or hide the whole
        // group by its combined verdict.
        renderGroupCollectiveResult(result) {
            const resultsEl = document.getElementById('verifier-report-results');
            if (!resultsEl) return;
            const groupEl = resultsEl.querySelector(`.verifier-report-group[data-group-id="${CSS.escape(result.groupId)}"]`);
            if (!groupEl) return;

            const { cls: verdictClass } = this.verdictClassFor(result.verdict);
            groupEl.dataset.collectiveVerdict = verdictClass;
            groupEl.classList.add(`verdict-${verdictClass}`);
            groupEl.querySelector(':scope > .sv-finding-head .sv-finding-verdict').innerHTML = this.verdictHeadHtml(result);
            this.setFindingComment(groupEl, result.comments);

            const slot = groupEl.querySelector('.verifier-report-group-collective');
            if (!slot) return;
            this.reportCardEls.set(result, slot);
            slot.innerHTML = this.quoteHtml(this.quoteViewOf(result))
                + this.truncationNoteHtml(result, this.t('⚠ Combined sources are long, only partially checked.'));
            this.appendFindingFeedback(groupEl, result);

            // A set-aside combined verdict takes its whole group row, sources
            // and all, to the lead section.
            const demotedCards = result.leadDemoted ? this.leadDemotedCards() : null;
            if (demotedCards) {
                demotedCards.appendChild(groupEl);
                this.renderReportLead();
            }
        }

        // Called when the collective check is skipped for want of a second
        // retrievable source. Marks the row so applyReportFilters() knows to
        // filter it by its members rather than leaving it permanently visible,
        // and puts the members' own verdicts in its head.
        hideGroupCollectiveSlot(groupId) {
            const resultsEl = document.getElementById('verifier-report-results');
            if (!resultsEl) return;
            const groupEl = resultsEl.querySelector(`.verifier-report-group[data-group-id="${CSS.escape(groupId)}"]`);
            if (!groupEl) return;
            groupEl.dataset.collectiveSkipped = 'true';
            const slot = groupEl.querySelector('.verifier-report-group-collective');
            if (slot) slot.style.display = 'none';
            const members = this.reportResults.filter(r => r.groupId === groupId);
            const head = groupEl.querySelector(':scope > .sv-finding-head .sv-finding-verdict');
            if (head) head.innerHTML = members.map(r => this.verdictLabelHtml(this.verdictClassFor(r.verdict).label)).join('');
            // With no combined verdict the members are counted one by one, so
            // a set-aside member says so on its own row. (A set-aside
            // combined verdict moves the whole group to the lead section.)
            for (const result of members) {
                if (!result.leadDemoted) continue;
                const verdictEl = this.reportCardEls.get(result)?.querySelector(':scope > .sv-finding-head .sv-finding-verdict');
                if (!verdictEl || verdictEl.querySelector('.sv-lead-aside-tag')) continue;
                verdictEl.insertAdjacentHTML('beforeend', this.findingTagHtml(this.t('Set aside: lead'), 'sv-lead-aside-tag'));
            }
        }

        // One source of a group: no claim line, since it is the group's.
        buildGroupRow(result) {
            const { cls: verdictClass } = this.verdictClassFor(result.verdict);
            const row = this.findingElement({
                classes: `verifier-report-group-row verdict-${verdictClass}`,
                ref: this.citationRefHtml(result),
                verdictHtml: this.verdictHeadHtml(result),
                comment: result.comments,
                details: this.quoteHtml(this.quoteViewOf(result))
                    + this.truncationNoteHtml(result, this.t('⚠ Source is long, only partially checked.')),
            });
            this.appendFindingLinks(row, { url: result.url });
            this.appendFindingFeedback(row, result);
            this.attachRefScrollHandler(row, result.refElement, result.claimText);
            return row;
        }

        // Neutralizes the characters that would break out of a wikitable cell
        // or start a template, tag, link, bold/italics or signature. Claims and
        // quoted source text are arbitrary prose (a claim about an inequality
        // has a `<` in it), so they cannot be trusted to be wikitext-safe.
        escapeWikitableCell(str) {
            return String(str == null ? '' : str)
                .replace(/\n/g, ' ')
                .replace(/\|/g, '&#124;')
                .replace(/\{/g, '&#123;')
                .replace(/\}/g, '&#125;')
                .replace(/</g, '&lt;')
                .replace(/\[/g, '&#91;')
                .replace(/''/g, '&#39;&#39;')
                .replace(/~~~/g, '&#126;&#126;&#126;');
        }

        // Where a report's citation number links to: the marker in the text
        // (`cite_ref-…`, unique per use), so a source cited four times leads
        // to the one claim the row is about. The footnote (`cite_note-…`),
        // which all four share, only when the marker has no such id.
        citationAnchor(refElement) {
            if (!refElement) return null;
            const marker = refElement.closest && refElement.closest('.reference');
            if (marker && marker.id && marker.id.startsWith('cite_ref')) {
                // MediaWiki percent-decodes link targets, so this keeps a ref
                // name with brackets or a pipe from ending the link early.
                return marker.id.replace(/[%[\]{}|<>]/g, encodeURIComponent);
            }
            const href = refElement.getAttribute('href');
            return href && href.startsWith('#') ? href.substring(1) : null;
        }

        escapeHtml(str) {
            return String(str ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        // The revision the check ran against, recorded so a logged verdict or
        // a talk-page report stays reproducible after the article moves on.
        // `wgRevisionId` is the revision actually on screen and so the one that
        // was read; it differs from `wgCurRevisionId` only when an old revision
        // is being viewed, which is exactly the case where naming the current
        // revision would be a lie.
        getArticleRevisionId() {
            if (typeof mw === 'undefined') return null;
            try {
                return normalizeRevisionId(mw.config.get('wgRevisionId'))
                    ?? normalizeRevisionId(mw.config.get('wgCurRevisionId'));
            } catch (e) {
                return null;
            }
        }

        getRevisionPermalinkUrl(revId) {
            if (!revId || typeof mw === 'undefined') return null;
            try {
                let server = mw.config.get('wgServer') || '';
                if (server.startsWith('//')) server = 'https:' + server;
                const script = mw.config.get('wgScript') || '/w/index.php';
                const title = mw.config.get('wgPageName') || '';
                return `${server}${script}?title=${encodeURIComponent(title)}&oldid=${revId}`;
            } catch (e) {
                return null;
            }
        }

        generateWikitextReport() {
            const articleTitle = typeof mw !== 'undefined' ? mw.config.get('wgTitle') : document.title;
            const revId = this.reportRevisionId;
            let wikitext = `== ${this.t('Citation verification report')} ==\n`;
            wikitext += `${this.t('This is an experimental check of the article sources by [[User:Alaexis/AI_Source_Verification|Source Verifier]]. Treat it with caution, be aware of its [[User:Alaexis/AI_Source_Verification#Limitations|limitations]] and feel free to leave feedback at [[User_talk:Alaexis/AI_Source_Verification|the talk page]].')}\n\n`;
            if (revId) {
                wikitext += `${this.t('Revision checked: ')}[[Special:PermanentLink/${revId}|${revId}]]\n\n`;
            }
            wikitext += `{| class="wikitable sortable"\n`;
            wikitext += `|-\n${this.t('! # !! Claim !! Verdict !! Source !! Quote !! Comments')}\n`;

            // Link a citation number to its marker on the analyzed revision,
            // so clicks from the report jump to the claim it was checked for
            // even after later edits have shifted numbering. HTML entities are
            // used for the square brackets so they don't confuse MediaWiki's
            // wikilink parser.
            const linkNum = (num, refElement) => {
                const refAnchor = this.citationAnchor(refElement);
                return (revId && refAnchor)
                    ? `[[Special:PermanentLink/${revId}#${refAnchor}|&#91;${num}&#93;]]`
                    : `[${num}]`;
            };

            // One row per claim: solo citations, and adjacent groups collapsed
            // to their single combined verdict (members linked, sources listed).
            const reportUnits = this.getCountedReportUnits();
            for (const r of reportUnits) {
                let verdictWiki;
                switch (r.verdict) {
                    case 'SUPPORTED': verdictWiki = this.t('{{tick}} Supported'); break;
                    case 'PARTIALLY SUPPORTED': verdictWiki = this.t('{{bang}} Partially supported'); break;
                    case 'NOT SUPPORTED': verdictWiki = this.t('{{cross}} Not supported'); break;
                    case 'SOURCE UNAVAILABLE': verdictWiki = this.t('{{hmmm}} Source unavailable'); break;
                    case SKIPPED_VERDICT: verdictWiki = this.t('Skipped (claim too short to check)'); break;
                    default: verdictWiki = this.t(r.verdict); break;
                }
                if (r.verdict === 'NOT SUPPORTED' && r.reason_type) {
                    verdictWiki += ` (${this.reasonTypeLabel(r.reason_type)})`;
                }
                let commentsClean = this.escapeWikitableCell((r.comments || '').replace(/\n/g, ' '));
                // Quote the located text, not the model's raw quote: on a
                // partial match the two differ, and only the former is
                // guaranteed to be in the source. Unverified quotes are left
                // out of the on-wiki report entirely.
                const quoteCell = r.quoteDisplay ? `''"${this.escapeWikitableCell(r.quoteDisplay)}"''` : '—';
                if (r.truncated && r.verdict !== 'SUPPORTED') {
                    const note = r.isGroup
                        ? this.t("''(Combined sources are long, only partially checked.)''")
                        : this.t("''(Source is long, only partially checked.)''");
                    commentsClean += (commentsClean ? ' ' : '') + note;
                }
                let citationCell;
                let sourceStr;
                if (r.isGroup) {
                    citationCell = (r.members || []).map(m => linkNum(m.citationNumber, m.refElement)).join('')
                        + ` <small>${this.t('(combined)')}</small>`;
                    const links = (r.members || []).filter(m => m.url).map(m => `[${m.url} ${m.citationNumber}]`);
                    sourceStr = links.length ? links.join(' ') : '—';
                } else {
                    citationCell = linkNum(r.citationNumber, r.refElement);
                    sourceStr = r.url ? `[${r.url} ${this.t('source')}]` : '—';
                }
                wikitext += `|-\n| ${citationCell} || ${this.escapeWikitableCell(r.claimText) || '—'} || ${verdictWiki} || ${sourceStr} || ${quoteCell} || ${commentsClean}\n`;
            }

            wikitext += `|}\n\n`;
            wikitext += this.leadReportLines('wikitext');

            wikitext += this.reportSummaryLines(reportUnits).join('\n') + `\n`;

            const providerId = this.reportProvider || this.currentProvider;
            const provider = this.providers[providerId];
            let modelDesc;
            if (providerId === 'publicai') {
                modelDesc = this.t('a PublicAI-hosted open-source LLM');
            } else if (providerId === 'huggingface') {
                modelDesc = this.t('a HuggingFace-hosted open-source LLM ({model})', { model: provider.model });
            } else if (providerId.startsWith('liftwing')) {
                modelDesc = this.t('a Wikimedia Lift Wing-hosted open-source LLM ({model})', { model: provider.model });
            } else {
                modelDesc = provider.model;
            }
            wikitext += this.t('Generated by [[User:Alaexis/AI_Source_Verification|Source Verifier]] {version} using {model} on ~~~~~.', { version: SCRIPT_VERSION, model: modelDesc });
            if (this.reportTokenUsage.input + this.reportTokenUsage.output > 0) {
                wikitext += this.t(' Tokens used: {input} input, {output} output.', { input: this.reportTokenUsage.input, output: this.reportTokenUsage.output });
            }
            wikitext += `\n`;

            return wikitext;
        }

        // The exports' summary, in wikitext: the verdict counts over the
        // claims checked, what was not checked (skipped or failed: neither is
        // a source that was unavailable), and where a stopped run stopped, so
        // a partial report never reads as the whole article.
        reportSummaryLines(reportUnits) {
            const counts = { supported: 0, partial: 0, notSupported: 0, unavailable: 0, notChecked: 0 };
            for (const r of reportUnits) {
                if (r.verdict === 'SUPPORTED') counts.supported++;
                else if (r.verdict === 'PARTIALLY SUPPORTED') counts.partial++;
                else if (r.verdict === 'NOT SUPPORTED') counts.notSupported++;
                else if (r.verdict === 'SOURCE UNAVAILABLE') counts.unavailable++;
                else counts.notChecked++;
            }
            const citationCount = reportUnits.reduce((n, u) => n + (u.groupSize || 1), 0);
            const claimsPhrase = citationCount === reportUnits.length
                ? this.t(reportUnits.length === 1 ? '{count} citation' : '{count} citations', { count: reportUnits.length })
                : this.t(reportUnits.length === 1 ? '{claims} claim ({citations} citations)' : '{claims} claims ({citations} citations)', { claims: reportUnits.length, citations: citationCount });
            const lines = [this.t("'''Summary:''' {supported} supported, {partial} partially supported, {notSupported} not supported, {unavailable} source unavailable out of {claims}.", { ...counts, claims: claimsPhrase })];
            if (counts.notChecked) {
                lines.push(this.t('Not checked: {count} (claim too short, or the check failed).', { count: counts.notChecked }));
            }
            if (this.reportStopped) {
                // An interrupted run is one whose page was left mid-run: the
                // saved copy says so, rather than that someone pressed Stop.
                const key = this.reportStopped.interrupted
                    ? (this.reportStopped.total === 1 ? 'Interrupted after {done} of {total} citation' : 'Interrupted after {done} of {total} citations')
                    : (this.reportStopped.total === 1 ? 'Cancelled after {done} of {total} citation' : 'Cancelled after {done} of {total} citations');
                lines.push(this.t(key, this.reportStopped) + '.');
            }
            return lines;
        }

        generatePlainTextReport() {
            const articleTitle = typeof mw !== 'undefined' ? mw.config.get('wgTitle') : document.title;
            const revId = this.reportRevisionId;
            let text = this.t('Citation Verification Report: {title}', { title: articleTitle }) + `\n`;
            text += this.t('Provider: {name}', { name: this.providers[this.reportProvider || this.currentProvider].name }) + `\n`;
            text += `${this.t('Source Verifier')} ${SCRIPT_VERSION}\n`;
            if (revId) {
                const permalink = this.getRevisionPermalinkUrl(revId);
                text += this.t('Revision: {rev}', { rev: `${revId}${permalink ? ` (${permalink})` : ''}` }) + `\n`;
            }
            text += `${'='.repeat(60)}\n\n`;

            const reportUnits = this.getCountedReportUnits();
            for (const r of reportUnits) {
                const claimExcerpt = r.claimText;
                const verdictLabel = (r.verdict === 'NOT SUPPORTED' && r.reason_type)
                    ? `${this.t(r.verdict)} (${this.reasonTypeLabel(r.reason_type)})`
                    : r.verdict === SKIPPED_VERDICT
                        ? this.t('Skipped (claim too short to check)')
                        : this.t(r.verdict);
                if (r.isGroup) {
                    const token = (r.groupCitationNumbers || []).map(n => `[${n}]`).join('');
                    text += `${token} ${this.t('(combined)')} ${verdictLabel}\n`;
                    text += `  ${this.t('Claim: {text}', { text: claimExcerpt })}\n`;
                    const urls = (r.members || []).filter(m => m.url).map(m => `[${m.citationNumber}] ${m.url}`);
                    if (urls.length) text += `  ${this.t('Sources: {urls}', { urls: urls.join(' | ') })}\n`;
                    if (r.quoteDisplay) text += `  ${this.t('Quote: "{text}"', { text: r.quoteDisplay })}\n`;
                    if (r.comments) text += `  ${this.t('Comments: {text}', { text: r.comments })}\n`;
                    if (r.truncated && r.verdict !== 'SUPPORTED') text += `  ${this.t('Note: Combined sources are long, only partially checked.')}\n`;
                } else {
                    text += `[${r.citationNumber}] ${verdictLabel}\n`;
                    text += `  ${this.t('Claim: {text}', { text: claimExcerpt })}\n`;
                    if (r.url) text += `  ${this.t('Source: {url}', { url: r.url })}\n`;
                    if (r.quoteDisplay) text += `  ${this.t('Quote: "{text}"', { text: r.quoteDisplay })}\n`;
                    if (r.comments) text += `  ${this.t('Comments: {text}', { text: r.comments })}\n`;
                    if (r.truncated && r.verdict !== 'SUPPORTED') text += `  ${this.t('Note: Source is long, only partially checked.')}\n`;
                }
                text += `\n`;
            }

            text += this.leadReportLines('plaintext');

            // The same summary as the wikitext's, without its bold markup.
            text += this.reportSummaryLines(reportUnits).map(l => l.replace(/'''/g, '')).join('\n') + `\n`;

            if (this.reportTokenUsage.input + this.reportTokenUsage.output > 0) {
                text += this.t('Tokens used: {input} input, {output} output', { input: this.reportTokenUsage.input, output: this.reportTokenUsage.output }) + `\n`;
            }

            return text;
        }

        async copyReportToClipboard(format) {
            const text = format === 'wikitext' ? this.generateWikitextReport() : this.generatePlainTextReport();
            return this.copyTextToClipboard(text);
        }

        async copyTextToClipboard(text) {
            try {
                await navigator.clipboard.writeText(text);
                mw.notify(this.t('Report copied to clipboard!'), { type: 'info', autoHide: true, autoHideSeconds: 3 });
            } catch (e) {
                // Fallback
                const textarea = document.createElement('textarea');
                textarea.value = text;
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                mw.notify(this.t('Report copied to clipboard!'), { type: 'info', autoHide: true, autoHideSeconds: 3 });
            }
        }

        // Lift Wing is unconditionally routed via Toolforge in core/providers.js.
        // This opt-in override now applies only to keyless HuggingFace calls.
        llmRouterConfigOverrides(provider = this.currentProvider) {
            if (useToolforgeLlmRouter() && provider === 'huggingface') {
                return { workerBase: TOOLFORGE_LLM_ROUTER_BASE };
            }
            return {};
        }

        // `citation` (the footnote's text) and `sourceUrl` tell the model what
        // the source is; with today's date they go above the source text.
        async callProviderAPI(claim, sourceInfo, { citation = null, sourceUrl = null } = {}) {
            const userContent = generateUserPrompt(claim, sourceInfo, { citation, sourceUrl, today: todayIsoDate() });
            return callProviderAPI(this.currentProvider, { apiKey: this.getCurrentApiKey(), model: this.providers[this.currentProvider].model, systemPrompt: this.localizeSystemPrompt(generateSystemPrompt()), userContent, ...this.llmRouterConfigOverrides() });
        }

        // Collective (multi-source) variant of callProviderAPI: same provider
        // routing, but the group system prompt and a pre-assembled multi-source
        // user message. `assembledText` comes from assembleGroupSources().
        async callProviderAPIGroup(claim, assembledText) {
            return callProviderAPI(this.currentProvider, { apiKey: this.getCurrentApiKey(), model: this.providers[this.currentProvider].model, systemPrompt: this.localizeSystemPrompt(generateGroupSystemPrompt()), userContent: generateGroupUserPrompt(claim, assembledText, { today: todayIsoDate() }), maxTokens: groupMaxTokens(this.currentProvider), ...this.llmRouterConfigOverrides() });
        }

        // ========================================
        // SEVERITY RANKING (opt-in)
        // ========================================

        // One severity pass for one flagged verdict. core/severity.js's
        // runSeverityPass() is the whole sequence, shared with the batch
        // pipeline; this binds the selected provider and turns a failed call
        // into an unranked result — here a failure costs one badge, not the
        // run. The severity prompt is deliberately not localized: subclaims
        // keep the claim's own wording, in the claim's language.
        async assessSeverity(input, retry) {
            const callModel = (systemPrompt, userContent) => callProviderAPI(this.currentProvider, {
                apiKey: this.getCurrentApiKey(),
                model: this.providers[this.currentProvider].model,
                systemPrompt,
                userContent,
                ...this.llmRouterConfigOverrides()
            });
            try {
                return await runSeverityPass(input, { callModel, retry });
            } catch (e) {
                return { tier: null, subclaims: null, error: e?.message || String(e), usage: null, failed: true };
            }
        }

        // Section heading path and enclosing paragraph for one citation: the
        // context the severity prompt uses to judge whether a subclaim is
        // central. One pass over the article, like Verify All's.
        articleContextFor(refElement) {
            const citation = { refElement };
            attachArticleContext([citation], document.getElementById('mw-content-text'));
            return { sectionTitle: citation.sectionTitle, paragraphText: citation.paragraphText };
        }

        reportArticleTitle() {
            return typeof mw !== 'undefined' ? mw.config.get('wgTitle') : document.title;
        }

        // The severity block under a verdict in the single-check view.
        async showSingleSeverity(parsed, verifyId) {
            const el = document.getElementById('verifier-severity');
            if (!el) return;
            el.innerHTML = `<div class="sv-severity-pending">${this.escapeHtml(this.t('Checking severity…'))}</div>`;
            const severity = await this.assessSeverity({
                claimText: this.activeClaim,
                sourceInfo: this.activeSource,
                sourceTruncated: this.activeSourceTruncated,
                verdict: parsed.verdict,
                reasonType: parsed.reason_type,
                articleTitle: this.reportArticleTitle(),
                ...this.articleContextFor(this.activeRefElement)
            }, { maxRetries: 3, shouldAbort: () => verifyId !== this.currentVerifyId });
            // A newer click (or a cleared result) owns the panel now.
            if (verifyId !== this.currentVerifyId) return;
            el.innerHTML = this.severityHtml(severity);
        }

        // The badge says what was found, not a rank: "key fact contradicted"
        // can be checked against the source, "T1" cannot. T2 covers two
        // different findings, so it reads its subclaims to say which.
        severityLabelFor(severity) {
            const anyContradicted = (severity.subclaims || []).some(s => s.status === SUBCLAIM_STATUSES.CONTRADICTED);
            switch (severity.tier) {
                case SEVERITY_TIERS.CENTRAL_CONTRADICTED: return { cls: 'high', label: this.t('Key fact contradicted') };
                case SEVERITY_TIERS.CENTRAL_ABSENT: return anyContradicted
                    ? { cls: 'medium', label: this.t('Detail contradicted') }
                    : { cls: 'medium', label: this.t('Key fact not in source') };
                case SEVERITY_TIERS.PERIPHERAL_ABSENT: return { cls: 'low', label: this.t('Only a minor detail missing') };
                // Discounted for one of two reasons, worded apart: the source
                // was cut off, or another source cited for the claim was
                // never read at all.
                case SEVERITY_TIERS.DISCOUNTED: return severity.unreadSources
                    ? { cls: 'low', label: this.t('Unclear: not every cited source was read') }
                    : { cls: 'low', label: this.t('Unclear: source only partly read') };
                case SEVERITY_TIERS.DISAGREEMENT: return { cls: 'low', label: this.t('Second check found it supported') };
                default: return { cls: 'none', label: this.t('Not ranked') };
            }
        }

        // Badge plus the subclaims that failed, which is what tells an editor
        // what to fix. Supported subclaims are left out; an unranked result
        // carries its error as a tooltip rather than as text.
        severityHtml(severity) {
            if (!severity) return '';
            const { cls, label } = this.severityLabelFor(severity);
            const title = !severity.tier && severity.error ? ` title="${this.escapeHtml(severity.error)}"` : '';
            return `<div class="sv-severity">`
                + `<span class="sv-severity-label">${this.escapeHtml(this.t('Severity'))}</span>`
                + `<span class="sv-severity-badge sv-severity-${cls}"${title}>${this.escapeHtml(label)}</span>`
                + this.severitySubclaimsHtml(severity)
                + `</div>`;
        }

        severitySubclaimsHtml(severity) {
            const items = (severity.subclaims || [])
                .filter(s => s.status !== SUBCLAIM_STATUSES.SUPPORTED)
                .map(s => `<li class="sv-subclaim sv-subclaim-${s.status}">`
                    + `<span class="sv-subclaim-status">${this.escapeHtml(s.status === SUBCLAIM_STATUSES.CONTRADICTED ? this.t('Contradicted') : this.t('Not in source'))}</span> `
                    + `<span class="sv-subclaim-text">${this.escapeHtml(s.text)}`
                    + (s.central ? '' : ` <span class="sv-subclaim-minor">${this.escapeHtml(this.t('(minor)'))}</span>`)
                    + `</span></li>`)
                .join('');
            return items ? `<ul class="sv-subclaims">${items}</ul>` : '';
        }

        // Second phase of Verify All, when severity ranking is on: one pass
        // per flagged claim. Run after every verdict rather than interleaved,
        // so the verdicts arrive as fast as they do without ranking, and
        // cards don't reorder while the editor is reading them — the sort is
        // applied once, when ranking ends. Only report units are ranked: a
        // group with a combined verdict is ranked on that, not on its rows.
        async rankReportBySeverity(delayBetweenCalls) {
            const units = this.getCountedReportUnits().filter(u => needsSeverity(u) && this.severityInputs.has(u));
            const startTime = Date.now();
            const articleTitle = this.reportArticleTitle();
            for (let k = 0; k < units.length; k++) {
                if (this.reportCancelled) break;
                const unit = units[k];
                this.updateReportProgress(k, units.length, this.t('Checking severity of [{num}]', { num: unit.citationNumber }), startTime);
                const input = this.severityInputs.get(unit);
                const severity = await this.assessSeverity({
                    ...input,
                    verdict: unit.verdict,
                    reasonType: unit.reason_type,
                    articleTitle
                }, {
                    maxRetries: 4,
                    minBackoffMs: 5000,
                    maxBackoffMs: 30000,
                    jitterMs: 0,
                    shouldAbort: () => this.reportCancelled
                });
                if (severity.usage) {
                    this.reportTokenUsage.input += severity.usage.input || 0;
                    this.reportTokenUsage.output += severity.usage.output || 0;
                }
                unit.severity = { tier: severity.tier, subclaims: severity.subclaims, error: severity.error, unreadSources: Boolean(input.unreadSources) };
                this.renderReportSeverity(unit);
                this.renderReportSummary();
                // Rate-limit pause only after a real model call; a truncated
                // omission is discounted without one.
                const called = severity.promptVersion || severity.failed;
                if (called && !this.reportCancelled && k < units.length - 1) {
                    await new Promise(r => setTimeout(r, delayBetweenCalls));
                }
            }
            this.applyReportSort();
        }

        // Puts a unit's severity on its card: what was found, in a few words
        // in the head line, and the failing subclaims in the details. The
        // card is a solo citation's; a group's, for its combined verdict
        // (the subclaims go with that verdict's evidence); or a group
        // member's, when the group's combined check was skipped and its
        // members are ranked one by one. Also records the tier on the
        // top-level card applyReportSort() moves.
        renderReportSeverity(unit) {
            const host = this.reportCardEls.get(unit);
            if (!host || !unit.severity) return;
            const card = host.classList.contains('sv-finding') ? host : host.closest('.sv-finding');
            const container = host === card ? host.querySelector(':scope > .sv-finding-details') : host;
            if (container) {
                let slot = container.querySelector(':scope > .sv-severity-slot');
                if (!slot) {
                    slot = document.createElement('div');
                    slot.className = 'sv-severity-slot';
                    container.insertBefore(slot, container.querySelector(':scope > .sv-finding-actions'));
                }
                slot.innerHTML = this.severitySubclaimsHtml(unit.severity);
            }
            const verdictEl = card && card.querySelector(':scope > .sv-finding-head .sv-finding-verdict');
            if (verdictEl) {
                const { cls, label } = this.severityLabelFor(unit.severity);
                let tag = verdictEl.querySelector('.sv-severity-tag');
                if (!tag) {
                    tag = document.createElement('span');
                    verdictEl.appendChild(tag);
                }
                tag.className = 'sv-finding-tag sv-severity-tag';
                tag.dataset.level = cls;
                tag.textContent = label;
                // An unranked card carries its error as a tooltip, not as text.
                if (!unit.severity.tier && unit.severity.error) tag.title = unit.severity.error;
                else tag.removeAttribute('title');
            }

            const block = host.closest('.verifier-report-card, .verifier-report-group');
            if (!block || !unit.severity.tier) return;
            const current = this.blockSeverity(block);
            // The block's doubt is the block's, whichever member's tier it
            // takes, so it is the same on both sides of the comparison.
            const candidate = {
                severityTier: unit.severity.tier,
                supportScore: typeof unit.support_score === 'number' ? unit.support_score : undefined,
                knowledgeDoubted: current.knowledgeDoubted
            };
            // A skipped group's members are ranked one by one; the block
            // sorts by the most serious of them.
            if (!block.dataset.severityTier || compareSeverity(candidate, current) < 0) {
                block.dataset.severityTier = candidate.severityTier;
                if (candidate.supportScore === undefined) delete block.dataset.supportScore;
                else block.dataset.supportScore = String(candidate.supportScore);
            }
        }

        // A top-level block's sort key for compareSeverity(): its tier and
        // support score when it was ranked, and whether the knowledge check
        // doubts its claim (set by renderReportKnowledge(), ranked or not).
        blockSeverity(block) {
            const knowledgeDoubted = block.dataset.knowledgeDoubted === '1';
            if (!block.dataset.severityTier) return { knowledgeDoubted };
            return {
                severityTier: block.dataset.severityTier,
                supportScore: block.dataset.supportScore === undefined ? undefined : Number(block.dataset.supportScore),
                knowledgeDoubted
            };
        }

        loadReportSort() {
            try {
                return localStorage.getItem('verifier_report_sort') === 'severity' ? 'severity' : 'document';
            } catch (e) {
                return 'document';
            }
        }

        setReportSort(sort) {
            this.reportSort = sort === 'severity' ? 'severity' : 'document';
            try {
                localStorage.setItem('verifier_report_sort', this.reportSort);
            } catch (e) {}
            this.applyReportSort();
            this.renderReportSummary();
        }

        // Orders the report's top-level blocks — solo cards and whole group
        // blocks, so a group's rows never come apart. Article order, unless
        // the report was severity-ranked or knowledge-checked and "Most
        // serious first" is chosen: then compareSeverity() (tier, then a
        // claim the knowledge check doubts, then lower support score), with
        // article order breaking ties and keeping everything unranked, in
        // place, after the ranked blocks. A doubt only reorders blocks within
        // a tier: it never lifts one over a more serious tier. Filters are
        // untouched: sorting only moves cards, it never hides one.
        applyReportSort() {
            const resultsEl = document.getElementById('verifier-report-results');
            if (!resultsEl) return;
            const bySeverity = (this.reportSeverity || this.reportKnowledge) && this.reportSort === 'severity';
            const blocks = Array.from(resultsEl.children).filter(el => el.dataset.docOrder !== undefined);
            blocks.sort((a, b) => (bySeverity ? compareSeverity(this.blockSeverity(a), this.blockSeverity(b)) : 0)
                || (Number(a.dataset.docOrder) - Number(b.dataset.docOrder)));
            const emptyEl = resultsEl.querySelector('.verifier-filter-empty');
            for (const el of blocks) resultsEl.insertBefore(el, emptyEl);
        }

        // Two pills, like the filter chips above them: the chosen order is
        // outlined in the accent colour.
        reportSortHtml() {
            const option = (key, label) => {
                const active = this.reportSort === key;
                return `<button type="button" class="sv-chip verifier-sort-option${active ? ' sv-chip-selected' : ''}" data-sort="${key}" aria-pressed="${active ? 'true' : 'false'}">${this.escapeHtml(label)}</button>`;
            };
            return `<div class="sv-chips verifier-sort" role="group" aria-label="${this.escapeHtml(this.t('Order'))}">`
                + `<span class="verifier-sort-label">${this.escapeHtml(this.t('Order'))}</span>`
                + option('document', this.t('Article order'))
                + option('severity', this.t('Most serious first'))
                + `</div>`;
        }

        // Runs the single collective verification for one adjacent-citation
        // group and renders its verdict into the existing group block. Reads
        // each member's already-fetched source from sourceCache, dedupes sources
        // shared by named refs, and falls back to SOURCE UNAVAILABLE (no LLM
        // call) when none of the grouped sources yielded usable content.
        async verifyGroupCollective(triggerCitation, citations, startTime, delayBetweenCalls, progressCurrent, progressTotal) {
            const groupId = triggerCitation.groupId;
            const members = citations
                .filter(c => c.groupId === groupId)
                .sort((a, b) => (a.groupIndex ?? 0) - (b.groupIndex ?? 0));
            if (members.length === 0) return;

            const claimText = members[0].claimText;
            const groupCitationNumbers = triggerCitation.groupCitationNumbers || members.map(m => m.citationNumber);

            // Dedupe by cache key so a source cited twice in the group (named
            // refs) is sent once, with both citation numbers on its label.
            // Shared with the batch pipeline via core/groups.js — see that
            // file's header for why this isn't reimplemented per caller.
            // Every member's own check has finished by now (members are
            // contiguous and run in order, and this runs at the group's
            // close), so a source its own check found no text behind (an
            // error page, a paywall preview) is unread here too, and the
            // combined check can't reach a verdict on a page every member
            // card calls Unavailable (core/groups.js's isJudgedUnavailable()).
            const groupMemberResults = this.reportResults.filter(r => r.groupId === groupId);
            const entries = groupSourceEntries(members, m => {
                const cacheKey = m.url
                    ? (m.pageNum ? `${m.url}|page=${m.pageNum}` : m.url)
                    : `__nourl_${m.citationNumber}`;
                const fetchResult = m.url
                    ? (this.sourceCache.get(cacheKey) || { content: null, error: null, status: null })
                    : { content: null, error: 'No URL found in reference', status: null };
                const own = groupMemberResults.find(r => r.citationNumber === m.citationNumber);
                return {
                    key: cacheKey, url: m.url || null, citation: m.referenceText || null,
                    content: fetchResult.content, error: fetchResult.error, status: fetchResult.status,
                    judgedUnavailable: Boolean(own && isJudgedUnavailable(own.verdict)),
                };
            });
            const truncated = entries.some(e => e.content && e.content.includes('\nTruncated: true'));
            // A cited source nobody could read discounts absence in the
            // severity pass, like truncation (core/groups.js's hasUnreadSource()).
            const unreadSources = hasUnreadSource(entries);
            const { text: assembledText, anyAvailable } = assembleGroupSources(entries);

            // When only one source is available the collective verdict would
            // duplicate the individual per-source result, so skip it.
            if (shouldSkipCollective(entries)) {
                this.reportGroupResults.set(groupId, { skipped: true, groupId });
                this.hideGroupCollectiveSlot(groupId);
                // Each member is now ranked as its own claim, on its own
                // source; a sibling that couldn't be read leaves its
                // absences unproven, as it would for a combined verdict.
                if (unreadSources) {
                    for (const r of this.reportResults) {
                        const input = r.groupId === groupId && this.severityInputs.get(r);
                        if (input) input.unreadSources = true;
                    }
                }
                // Marking the group skipped changes what getReportUnits()
                // returns for it (members instead of nothing), so the pills and
                // the filter state both have to be recomputed — the success
                // path below does the same. Without this a group skipped as the
                // last step of a run keeps stale counts until the next toggle.
                this.renderReportSummary();
                this.applyReportFilters();
                return;
            }

            const providerConfig = this.providers[this.currentProvider] || {};
            const base = {
                groupId,
                isGroup: true,
                groupSize: members.length,
                groupCitationNumbers,
                citationNumber: groupCitationNumbers.join(', '),
                claimText,
                refElement: members[0].refElement,
                members: members.map(m => ({ citationNumber: m.citationNumber, url: m.url || null, refElement: m.refElement })),
                memberUrls: entries.map(e => e.url).filter(Boolean),
                url: (entries.find(e => e.url) || {}).url || null,
                truncated,
                providerName: providerConfig.name || this.currentProvider || '',
                model: providerConfig.model || '',
            };

            let result;
            if (!anyAvailable) {
                result = { ...base, verdict: 'SOURCE UNAVAILABLE', support_score: 0, comments: this.t('None of the grouped sources could be retrieved.') };
            } else {
                try {
                    const apiResult = await withRetry(
                        () => this.callProviderAPIGroup(claimText, assembledText),
                        {
                            maxRetries: 4,
                            minBackoffMs: 5000,
                            maxBackoffMs: 30000,
                            jitterMs: 0,
                            shouldAbort: () => this.reportCancelled,
                            onAttemptFailed: ({ backoff, willRetry }) => {
                                if (willRetry) {
                                    this.updateReportProgress(
                                        progressCurrent, progressTotal,
                                        this.t('Rate limited, retrying in {secs}s...', { secs: Math.round(backoff / 1000) }),
                                        startTime
                                    );
                                }
                            },
                        }
                    );
                    const parsed = this.parseVerificationResult(apiResult.text);
                    this.reportTokenUsage.input += apiResult.usage.input;
                    this.reportTokenUsage.output += apiResult.usage.output;
                    // The group quote is checked against the assembled text of
                    // every source in the group, so a verbatim quote from any
                    // one of them verifies.
                    const quoteView = this.buildQuoteView(parsed, assembledText);
                    result = {
                        ...base,
                        verdict: parsed.verdict,
                        support_score: parsed.support_score,
                        comments: parsed.comments,
                        reason_type: parsed.reason_type,
                        sourceQuote: quoteView.quote,
                        quoteDisplay: quoteView.display,
                        quoteVerified: quoteView.verified,
                        quoteStatus: quoteView.status,
                    };
                    // Ranked on the same assembled text the combined verdict
                    // was reached on.
                    if (this.reportSeverity) {
                        this.severityInputs.set(result, {
                            claimText,
                            sourceInfo: assembledText,
                            sourceTruncated: truncated,
                            unreadSources,
                            sectionTitle: members[0].sectionTitle,
                            paragraphText: members[0].paragraphText
                        });
                    }
                } catch (e) {
                    result = { ...base, verdict: 'ERROR', support_score: null, comments: e.message };
                }
            }

            // Collective verdicts were previously unlogged. They need a check
            // id for the same reason the per-source rows do — they are a
            // verdict the user is shown and can disagree with. kind='group'
            // and the joined citation numbers keep them distinguishable;
            // source_url stays null because there were several.
            if (result.verdict !== 'ERROR') {
                try {
                    result.checkId = this.logVerification(result, {
                        kind: 'group',
                        citationNumber: result.citationNumber,
                        sourceUrl: null,
                        claimText,
                        sourceInfo: assembledText,
                    });
                } catch (e) {}
            }

            result.inLead = Boolean(members[0].inLead);
            result.leadDemoted = this.demotesInReport(result);
            this.reportGroupResults.set(groupId, result);
            this.renderGroupCollectiveResult(result);
            this.renderReportSummary();
            this.applyReportFilters();

            // Rate-limit pause after the collective call, matching the per-source path.
            if (!this.reportCancelled) {
                await new Promise(r => setTimeout(r, delayBetweenCalls));
            }
        }

        // Merges per-source results and collective group verdicts into one
        // entry per claim (document order): solo citations pass through; an
        // adjacent group collapses to its collective verdict. Groups whose
        // collective check hasn't completed yet are omitted until it does.
        // Used by the summary counts and the wikitext/plaintext exporters.
        // Shared with the batch pipeline via core/groups.js's
        // mergeReportUnits() — see that file's header.
        // ========================================
        // LEAD CHECK (core/lead.js, core/lead-check.js)
        // ========================================

        // The lead's sentences and the body they summarize, read once per page
        // view: the article under the sidebar doesn't change. Null for an
        // article with no body (no headings) or no lead prose, which gets no
        // lead check and no demotion.
        articleLead() {
            if (this._articleLead !== undefined) return this._articleLead;
            let lead = null;
            try {
                const root = document.getElementById('mw-content-text');
                const sentences = root ? leadSentences(root) : [];
                if (sentences.length) {
                    const body = articleBody(root, { leadText: sentences.map(s => s.text).join(' ') });
                    if (body.text) lead = { sentences, body, paragraphs: new Set(leadParagraphs(root)) };
                }
            } catch (e) {
                console.warn('[Verifier] Could not read the lead:', e);
            }
            this._articleLead = lead;
            return lead;
        }

        isLeadProseRef(refElement) {
            const lead = this.articleLead();
            const p = refElement && refElement.closest('p');
            return Boolean(lead && p && lead.paragraphs.has(p));
        }

        // A single check's verdict, set aside under the same rule Verify All
        // applies: lead prose, an article with a body, the setting on, and a
        // partial or omission verdict.
        isDemotedLeadVerdict(refElement, verdict, reasonType) {
            return this.leadCheckEnabled && this.isLeadProseRef(refElement) && isLeadDemotedVerdict(verdict, reasonType);
        }

        // The same, for a report row: asks the run's own lead state rather
        // than the setting, which may change while the run is going.
        demotesInReport(result) {
            return Boolean(this.reportLead && result.inLead && isLeadDemotedVerdict(result.verdict, result.reason_type));
        }

        // Units the summary, the severity ranking and the exports count:
        // everything but set-aside lead citations, which are shown apart, in
        // the lead section.
        getCountedReportUnits() {
            return this.getReportUnits().filter(u => !u.leadDemoted);
        }

        // The lead check's section for a new run: the same header as the
        // citations' (chevron, name, status) over its findings, the covered
        // sentences, and a list the set-aside lead citations' rows are moved
        // into (they keep their feedback controls, so they are moved, not
        // re-rendered). It starts closed in a full report, where it sits
        // above the citations and so must not push them about as its results
        // arrive, and open when the lead check is all there is. Another check
        // (the uncited-text check) gets a section of the same shape.
        resetReportLead() {
            const el = document.getElementById('verifier-report-lead');
            if (!el) return;
            el.innerHTML = '';
            if (!this.reportLead) return;
            const section = document.createElement('details');
            section.className = 'sv-section';
            section.open = this.reportLeadOnly;
            section.innerHTML = `<summary><span class="sv-chevron"></span>`
                + `<span class="sv-section-title">${this.escapeHtml(this.t('Lead vs body'))}</span>`
                + `<span class="sv-section-status"></span></summary>`
                + `<div class="sv-section-body"><div class="sv-lead-check"></div>`
                + `<details class="sv-sublist sv-lead-demoted" style="display:none"><summary><span class="sv-chevron"></span><span class="sv-sublist-title"></span></summary>`
                + `<div class="sv-sublist-note">${this.escapeHtml(this.t('In the lead, a statement can be supported by the article body instead of its own citation, so a lead citation that backs only part of its claim, or none of it, is not counted as a problem. The lead check above covers what the body says. These are worth a look when the claim is contentious.'))}</div>`
                + `<div class="sv-lead-demoted-cards sv-rows"></div></details></div>`;
            el.appendChild(section);
            this.renderReportLead();
        }

        leadDemotedCards() {
            return document.querySelector('#verifier-report-lead .sv-lead-demoted-cards');
        }

        renderReportLead() {
            const section = document.querySelector('#verifier-report-lead .sv-section');
            if (!section || !this.reportLead) return;
            section.querySelector(':scope > summary .sv-section-status').textContent = this.leadStatusText(this.reportLead);
            const check = section.querySelector('.sv-lead-check');
            // Re-rendered as results arrive; a row the editor opened stays
            // open, and so does the list of covered sentences.
            const open = new Set([...check.querySelectorAll('.sv-finding.sv-expanded')].map(row => row.dataset.leadIndex));
            const coveredOpen = Boolean(check.querySelector('.sv-lead-covered[open]'));
            check.innerHTML = this.leadCheckHtml(this.reportLead);
            const covered = check.querySelector('.sv-lead-covered');
            if (covered) covered.open = coveredOpen;
            check.querySelectorAll('.sv-finding[data-lead-index]').forEach(row => {
                if (open.has(row.dataset.leadIndex)) this.toggleFinding(row, true);
                // Opening a row shows its sentence in the article, as a
                // citation's row shows its citation.
                row.addEventListener('click', (e) => {
                    if (this.isFindingSummaryClick(row, e) && !row.classList.contains('sv-expanded')) {
                        this.scrollToLeadSentence(Number(row.dataset.leadIndex));
                    }
                });
            });
            const demoted = section.querySelector('.sv-lead-demoted');
            const cards = this.leadDemotedCards();
            if (demoted && cards) {
                const count = cards.children.length;
                demoted.style.display = count ? '' : 'none';
                demoted.querySelector('.sv-sublist-title').textContent = this.t(
                    count === 1 ? '{count} lead citation set aside' : '{count} lead citations set aside', { count });
            }
        }

        leadFindings(lead) {
            return (lead.results || []).filter(r => r.outcome === LEAD_OUTCOMES.NOT_COVERED || r.outcome === LEAD_OUTCOMES.CONTRADICTED);
        }

        // The lead check's state in a few words, beside its name in its
        // section's header, from
        // { sentences, results, state: 'pending' | 'running' | 'done' | 'stopped' }.
        // 'stopped': the run was stopped before the lead check began.
        leadStatusText(lead) {
            const results = lead.results || [];
            const total = lead.sentences.length;
            if (lead.state === 'stopped') return this.t('not checked (stopped)');
            if (lead.state === 'pending') return this.t('runs after the citations');
            if (lead.state === 'running') return this.t('checking, {done} of {total}', { done: results.length, total });
            const covered = results.filter(r => r.outcome === LEAD_OUTCOMES.COVERED).length;
            return this.t('{covered} of {total} sentences covered', { covered, total });
        }

        // The section's contents, from the lead check's state alone: its
        // notes, a row per finding, and the covered sentences folded away.
        leadCheckHtml(lead) {
            const results = lead.results || [];
            const covered = results.filter(r => r.outcome === LEAD_OUTCOMES.COVERED);
            // Every sentence without a verdict, including any a Stop during
            // the check never reached: those have no result at all.
            const uncheckedCount = lead.sentences.length - results.filter(r => r.verdict).length;
            const notes = [];
            if (lead.bodyTruncated) {
                notes.push(this.t('The body is long, so only the sections closest to the lead were sent. A sentence reported as not covered may be in a section that was left out.'));
            }
            if (lead.state === 'done' && uncheckedCount > 0) {
                notes.push(this.t(uncheckedCount === 1 ? '{count} lead sentence could not be checked.' : '{count} lead sentences could not be checked.', { count: uncheckedCount }));
            }
            const findings = this.leadFindings(lead);
            const coveredHtml = covered.length
                ? `<details class="sv-sublist sv-lead-covered"><summary><span class="sv-chevron"></span><span class="sv-sublist-title">${this.escapeHtml(this.t('Covered in the body ({count})', { count: covered.length }))}</span></summary><ul>`
                    + covered.map(r => `<li>${this.escapeHtml(r.text)}${r.section ? ` <span class="sv-lead-section">(${this.escapeHtml(r.section)})</span>` : ''}</li>`).join('')
                    + `</ul></details>`
                : '';
            return notes.map(n => `<div class="sv-section-note">${this.escapeHtml(n)}</div>`).join('')
                + (findings.length ? `<div class="sv-rows">${findings.map(r => this.leadFindingCardHtml(r)).join('')}</div>` : '')
                + coveredHtml;
        }

        leadFindingCardHtml(r) {
            const contradicted = r.outcome === LEAD_OUTCOMES.CONTRADICTED;
            // quoteText is core/quote.js's verifiedText: only text located in
            // the body is ever shown.
            const quote = r.quoteText
                ? `<div class="sv-quote"><span class="sv-quote-label">${this.escapeHtml(this.t('From the body'))}</span>`
                    + `<div class="sv-quote-text">“${this.escapeHtml(r.quoteText)}”</div></div>`
                : '';
            const section = r.section
                ? `<div class="sv-finding-note">${this.escapeHtml(this.t('Section: {section}', { section: r.section }))}</div>`
                : '';
            return this.findingHtml({
                classes: `sv-lead-finding verdict-${contradicted ? 'not-supported' : 'partial'}`,
                attrs: ` data-lead-index="${Number(r.index)}"`,
                verdictHtml: this.verdictLabelHtml(contradicted ? this.t('Contradicts the body') : this.t('Not covered in the body')),
                claim: r.text,
                comment: r.comments,
                details: quote + section,
            });
        }

        scrollToLeadSentence(index) {
            const sentence = this.reportLead && this.reportLead.sentences.find(s => s.index === index);
            const block = sentence && sentence.block;
            if (!block || !block.isConnected) return;
            block.scrollIntoView({ behavior: 'smooth', block: 'center' });
            this.clearHighlights();
            this.highlightSentence(block, sentence.text);
        }

        // ========================================
        // REPORT ROWS
        // ========================================
        //
        // One row for every check's findings: a citation, a group of
        // adjacent citations and each of its sources, a lead sentence, and
        // whatever check comes next. Closed, a row is three things in three
        // text styles: a head line (the reference and verdict, strong; a few
        // words of qualification such as the reason and the severity, quiet),
        // the claim on one line, and the model's comment on three, quiet. Its
        // verdict's colour is its stripe and nothing else. Everything else is
        // in its details, one click away: the full claim and comment, the
        // quote, the failing subclaims, the caveats, and the links to edit
        // the section, open the source and say whether the verdict was right.
        // A report of fifty citations stays a list that can be read down, and
        // a check that has more to say adds it to the details, not to every
        // row.

        findingHtml({ classes = '', attrs = '', ref = '', verdictHtml = '', claim = '', comment = '', details = '', detailsAfter = '' }) {
            const toggleLabel = this.escapeHtml(this.t('Details'));
            return `<div class="sv-finding ${classes}"${attrs}>`
                + `<div class="sv-finding-head"><div class="sv-finding-headline">${ref}<span class="sv-finding-verdict">${verdictHtml}</span></div>`
                + `<button type="button" class="sv-finding-toggle" aria-expanded="false" title="${toggleLabel}" aria-label="${toggleLabel}"><span class="sv-chevron"></span></button></div>`
                + (claim ? `<div class="sv-finding-claim">${this.escapeHtml(claim)}</div>` : '')
                + (comment ? `<div class="sv-finding-comment">${this.escapeHtml(comment)}</div>` : '')
                + `<div class="sv-finding-details" hidden>${details}<div class="sv-finding-actions"><span class="sv-finding-links"></span></div>${detailsAfter}</div>`
                + `</div>`;
        }

        findingElement(options) {
            const wrap = document.createElement('div');
            wrap.innerHTML = this.findingHtml(options);
            return wrap.firstElementChild;
        }

        verdictLabelHtml(label) {
            return `<span class="sv-verdict">${this.escapeHtml(label)}</span>`;
        }

        // A qualifier in a head line: a few quiet words after the verdict.
        findingTagHtml(text, cls = '') {
            return `<span class="sv-finding-tag${cls ? ` ${cls}` : ''}">${this.escapeHtml(text)}</span>`;
        }

        // A citation's (or a group's combined) verdict and its reason.
        verdictHeadHtml(result) {
            const reason = result.verdict === 'NOT SUPPORTED' && result.reason_type
                ? this.findingTagHtml(this.reasonTypeLabel(result.reason_type))
                : '';
            return this.verdictLabelHtml(this.verdictClassFor(result.verdict).label) + reason;
        }

        citationRefHtml(result) {
            return `<span class="sv-finding-ref">[${this.escapeHtml(String(result.citationNumber))}]</span>`;
        }

        truncationNoteHtml(result, text) {
            return result.truncated && result.verdict !== 'SUPPORTED'
                ? `<div class="sv-finding-note">${this.escapeHtml(text)}</div>`
                : '';
        }

        // The links of a row's details: Edit section for a verdict there is
        // something to do about, and the source itself, named by its host.
        appendFindingLinks(row, { editRef = null, url = null } = {}) {
            const links = row.querySelector(':scope > .sv-finding-details > .sv-finding-actions > .sv-finding-links');
            if (!links) return;
            const add = (href, text, cls) => {
                const a = document.createElement('a');
                a.className = cls;
                a.href = href;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.textContent = text;
                links.appendChild(a);
                return a;
            };
            if (editRef) this.bindEditLink(add(this.buildEditUrl(editRef), this.t('Edit section'), 'sv-link sv-edit-link'), editRef);
            const host = url ? this.sourceHost(url) : '';
            if (host) add(url, `${host} ↗`, 'sv-link sv-source-link');
        }

        sourceHost(url) {
            try {
                return new URL(url).hostname.replace(/^www\./, '');
            } catch (e) {
                return '';
            }
        }

        appendFindingFeedback(row, result) {
            const feedback = this.buildFeedbackControls(result);
            if (feedback) row.querySelector(':scope > .sv-finding-details > .sv-finding-actions').appendChild(feedback);
        }

        // The comment line of a card, set once the verdict it explains is in
        // (a group's comes with its combined check).
        setFindingComment(card, text) {
            let el = card.querySelector(':scope > .sv-finding-comment');
            if (!text) {
                if (el) el.remove();
                return;
            }
            if (!el) {
                el = document.createElement('div');
                el.className = 'sv-finding-comment';
                card.insertBefore(el, card.querySelector(':scope > .sv-finding-details'));
            }
            el.textContent = text;
        }

        // One row open at a time: opening a row closes any other, except the
        // group it belongs to (or the sources inside it, if it is a group).
        toggleFinding(card, open = !card.classList.contains('sv-expanded')) {
            if (open) {
                const view = card.closest('#verifier-report-view') || document;
                view.querySelectorAll('.sv-finding.sv-expanded').forEach(other => {
                    if (other !== card && !other.contains(card) && !card.contains(other)) this.toggleFinding(other, false);
                });
            }
            const details = card.querySelector(':scope > .sv-finding-details');
            const toggle = card.querySelector(':scope > .sv-finding-head > .sv-finding-toggle');
            card.classList.toggle('sv-expanded', open);
            if (details) details.hidden = !open;
            if (toggle) toggle.setAttribute('aria-expanded', String(open));
        }

        // Whether a click on a card landed on its summary: the head, claim
        // or comment of a closed card, and only the head of an open one,
        // whose text is there to be read and selected. Never a link or
        // button, a card nested inside it, or the end of selecting text.
        isFindingSummaryClick(card, e) {
            const target = e.target;
            if (!target || !target.closest) return false;
            if (target.closest('a, button, input, select, textarea, label, summary, .oo-ui-widget')) return false;
            if (target.closest('.sv-finding') !== card) return false;
            const details = target.closest('.sv-finding-details');
            if (details && card.contains(details)) return false;
            if (card.classList.contains('sv-expanded')) {
                const head = target.closest('.sv-finding-head');
                if (!head || head.parentElement !== card) return false;
            }
            const selection = typeof window !== 'undefined' && window.getSelection ? window.getSelection() : null;
            if (selection && !selection.isCollapsed && card.contains(selection.anchorNode)) return false;
            return true;
        }

        // The report's one click listener for cards: its toggle, or a click
        // on its summary, opens or closes a card.
        handleFindingClick(e) {
            const card = e.target && e.target.closest ? e.target.closest('.sv-finding') : null;
            if (!card) return;
            const toggle = e.target.closest('.sv-finding-toggle');
            if ((toggle && toggle.closest('.sv-finding') === card) || this.isFindingSummaryClick(card, e)) {
                this.toggleFinding(card);
            }
        }

        // A card asked for from outside the report (its citation clicked in
        // the article): opened, and so is whatever holds it (its group, the
        // lead panel and its set-aside list).
        revealReportCard(el) {
            for (let node = el; node; node = node.parentElement) {
                if (node.tagName === 'DETAILS') node.open = true;
                if (node.classList && node.classList.contains('sv-finding')) this.toggleFinding(node, true);
            }
        }

        // The lead phase of Verify All (or all of "Check the lead against the
        // body"): core/lead-check.js's runLeadCheck() with the selected
        // provider. A failed call costs its sentences, listed as unchecked,
        // not the check. Not logged: the verification log has no field to
        // tell a lead sentence from a citation.
        async runReportLeadCheck(delayBetweenCalls, startTime) {
            const lead = this.reportLead;
            const provider = this.currentProvider;
            const total = lead.sentences.length;
            const phase = this.t('Checking the lead against the body');
            lead.state = 'running';
            this.updateReportProgress(0, total, phase, startTime);
            this.renderReportLead();
            const callModel = (systemPrompt, userContent) => callProviderAPI(provider, {
                apiKey: this.getCurrentApiKey(),
                model: this.providers[provider].model,
                systemPrompt,
                userContent,
                maxTokens: groupMaxTokens(provider),
                ...this.llmRouterConfigOverrides()
            });
            let run = null;
            try {
                run = await runLeadCheck({ sentences: lead.sentences, body: lead.body, articleTitle: this.reportArticleTitle() }, {
                    callModel,
                    systemPrompt: this.localizeSystemPrompt(generateLeadSystemPrompt()),
                    chunkSize: leadChunkSize(provider),
                    retry: { maxRetries: 4, minBackoffMs: 5000, maxBackoffMs: 30000, jitterMs: 0, shouldAbort: () => this.reportCancelled },
                    pause: () => new Promise(r => setTimeout(r, delayBetweenCalls)),
                    shouldAbort: () => this.reportCancelled,
                    onChunkError: e => {
                        console.warn('[Verifier] Lead check call failed:', e);
                        return 'error';
                    },
                    onChunk: results => {
                        lead.results = results.slice();
                        this.updateReportProgress(results.length, total, phase, startTime);
                        this.renderReportLead();
                    }
                });
            } catch (e) {
                console.warn('[Verifier] Lead check failed:', e);
            }
            if (run) {
                lead.results = run.results;
                lead.bodyTruncated = run.bodyTruncated;
                this.reportTokenUsage.input += run.usage.input || 0;
                this.reportTokenUsage.output += run.usage.output || 0;
            }
            lead.state = 'done';
            this.renderReportLead();
            this.renderReportSummary();
        }

        // The lead section of the exports: what the lead says that the body
        // doesn't cover or contradicts, and a count of the set-aside lead
        // citations (shown apart, not in the table above).
        leadReportLines(format) {
            const lead = this.reportLead;
            if (!lead || lead.state === 'pending' || lead.state === 'running') return '';
            // Stopped before the lead check began: say so rather than leave
            // the section out, so the report doesn't read as if it never ran.
            if (lead.state === 'stopped') {
                const line = `${this.t('Lead vs body')}: ${this.t('not checked (stopped)')}`;
                return format === 'wikitext' ? `=== ${this.t('Lead vs body')} ===\n${this.t('not checked (stopped)')}\n\n` : `${line}\n\n`;
            }
            const results = lead.results || [];
            const covered = results.filter(r => r.outcome === LEAD_OUTCOMES.COVERED).length;
            const flagged = results.filter(r => r.outcome === LEAD_OUTCOMES.NOT_COVERED || r.outcome === LEAD_OUTCOMES.CONTRADICTED);
            const demoted = this.getReportUnits().filter(u => u.leadDemoted).length;
            const findingLabel = r => (r.outcome === LEAD_OUTCOMES.CONTRADICTED ? this.t('Contradicts the body') : this.t('Not covered in the body'));
            const stoppedAt = results.length < lead.sentences.length
                ? ' ' + this.t('Stopped after {done} of {total} sentences.', { done: results.length, total: lead.sentences.length })
                : '';
            const summary = this.t('{covered} of {total} lead sentences are covered in the body.', { covered, total: lead.sentences.length }) + stoppedAt;
            const demotedLine = demoted
                ? this.t(demoted === 1 ? '{count} lead citation was set aside: its source backs only part of its claim, which in the lead the body may cover.' : '{count} lead citations were set aside: their sources back only part of their claims, which in the lead the body may cover.', { count: demoted })
                : '';
            if (format === 'wikitext') {
                let text = `=== ${this.t('Lead vs body')} ===\n${summary}\n`;
                if (flagged.length) {
                    text += `{| class="wikitable"\n|-\n${this.t('! Lead sentence !! Finding !! Quote from the body !! Comments')}\n`;
                    for (const r of flagged) {
                        const quote = r.quoteText ? `''"${this.escapeWikitableCell(r.quoteText)}"''` : '—';
                        text += `|-\n| ${this.escapeWikitableCell(r.text)} || ${findingLabel(r)} || ${quote} || ${this.escapeWikitableCell(r.comments || '')}\n`;
                    }
                    text += `|}\n`;
                }
                if (demotedLine) text += `${demotedLine}\n`;
                return text + `\n`;
            }
            let text = `${this.t('Lead vs body')}\n${summary}\n\n`;
            for (const r of flagged) {
                text += `${findingLabel(r)}\n  ${this.t('Lead sentence: {text}', { text: r.text })}\n`;
                if (r.quoteText) text += `  ${this.t('Quote: "{text}"', { text: r.quoteText })}\n`;
                if (r.comments) text += `  ${this.t('Comments: {text}', { text: r.comments })}\n`;
                text += `\n`;
            }
            if (demotedLine) text += `${demotedLine}\n\n`;
            return text;
        }

        // ========================================
        // UNCITED-TEXT CHECK (core/uncited.js, core/uncited-check.js)
        // ========================================

        // The body sentences no citation covers (the whole article's, when it
        // has no headings), read once per page view like the lead. Null when
        // there are none.
        // Always an object, so that with the setting on the report always
        // has the section: one with no sentences says why (none uncited, or
        // `readError`) rather than leaving the editor to wonder where it went.
        articleUncited() {
            if (this._articleUncited !== undefined) return this._articleUncited;
            let uncited = null;
            try {
                const root = document.getElementById('mw-content-text');
                if (root) uncited = uncitedSentences(root);
            } catch (e) {
                console.warn('[Verifier] Could not read the uncited text:', e);
            }
            this._articleUncited = uncited
                || { sentences: [], paragraphs: [], opening: '', total: 0, capped: false, usesLead: false, stats: null, readError: true };
            return this._articleUncited;
        }

        // The model the uncited-text check runs on, { provider, model, name }:
        // the citation checks' own when the editor pays for their provider,
        // else Lift Wing's (core/uncited-check.js's uncitedModelFor()).
        uncitedModel() {
            return uncitedModelFor(this.currentProvider);
        }

        // Providers without a storage key must not read localStorage["null"].
        apiKeyFor(providerId) {
            const provider = this.providers[providerId];
            if (!provider) return null;
            if (provider.builtInKey) return provider.builtInKey;
            return provider.storageKey ? localStorage.getItem(provider.storageKey) : null;
        }

        // The uncited-text check's section for a new run, the same shape as
        // the lead check's: a header (chevron, name, status) over its notes
        // and findings. Closed, for the lead's reason: it sits above the
        // citations, and its results arriving must not push them about.
        resetReportUncited() {
            const el = document.getElementById('verifier-report-uncited');
            if (!el) return;
            el.innerHTML = '';
            if (!this.reportUncited) return;
            const section = document.createElement('details');
            section.className = 'sv-section';
            section.open = this.reportUncitedOnly;
            section.innerHTML = `<summary><span class="sv-chevron"></span>`
                + `<span class="sv-section-title">${this.escapeHtml(this.t('Uncited text'))}</span>`
                + `<span class="sv-section-status"></span></summary>`
                + `<div class="sv-section-body sv-uncited-check"></div>`;
            el.appendChild(section);
            this.renderReportUncited();
        }

        renderReportUncited() {
            const section = document.querySelector('#verifier-report-uncited .sv-section');
            if (!section || !this.reportUncited) return;
            section.querySelector(':scope > summary .sv-section-status').textContent = this.uncitedStatusText(this.reportUncited);
            const body = section.querySelector('.sv-uncited-check');
            // Re-rendered as the check moves on; a row the editor opened
            // stays open.
            const open = new Set([...body.querySelectorAll('.sv-finding.sv-expanded')].map(row => row.dataset.uncitedIndex));
            const listOpen = Boolean(body.querySelector('.sv-uncited-read[open]'));
            body.innerHTML = this.uncitedCheckHtml(this.reportUncited);
            if (listOpen) body.querySelector('.sv-uncited-read')?.setAttribute('open', '');
            body.querySelectorAll('.sv-finding[data-uncited-index]').forEach(row => {
                if (open.has(row.dataset.uncitedIndex)) this.toggleFinding(row, true);
                // Opening a row shows its sentence in the article, as a lead
                // row shows its sentence.
                row.addEventListener('click', (e) => {
                    if (this.isFindingSummaryClick(row, e) && !row.classList.contains('sv-expanded')) {
                        this.scrollToUncitedSentence(Number(row.dataset.uncitedIndex));
                    }
                });
            });
        }

        // The check's state in a few words, beside its name, from
        // { sentences, findings, done, state: 'pending' | 'running' | 'done' | 'stopped' }.
        // 'stopped': the run was stopped before the check began.
        uncitedStatusText(uncited) {
            const total = uncited.sentences.length;
            if (uncited.readError) return this.t('could not read the article text');
            if (total === 0) return this.t('no uncited sentences to check');
            if (uncited.state === 'stopped') return this.t('not checked (stopped)');
            if (uncited.state === 'pending') return this.t('runs after the citations');
            if (uncited.state === 'running') return this.t('checking, {done} of {total}', { done: uncited.done || 0, total });
            const count = (uncited.findings || []).length;
            if (count) return this.t('{count} of {total} sentences may be wrong', { count, total });
            // A call that failed, or a Stop part-way, leaves sentences
            // unread: "nothing found" then covers only those that were read,
            // and the header says so, since it is all a closed section shows.
            const checked = (uncited.done || 0) - (uncited.unchecked || []).length;
            return checked < total
                ? this.t('nothing found in {checked} of {total} sentences', { checked: Math.max(0, checked), total })
                : this.t('nothing found in {total} sentences', { total });
        }

        // The section's contents, from the check's state alone: its notes,
        // then a row per finding. Findings arrive at the end, once they can
        // be ranked. Not counted in the summary, not exported and not
        // logged: they are the model's doubts, unvalidated, and a prompt to
        // look for a source.
        uncitedCheckHtml(uncited) {
            const total = uncited.sentences.length;
            const findings = uncited.findings || [];
            const unchecked = uncited.unchecked || [];
            const done = uncited.done || 0;
            const model = uncited.model.name;
            const notes = [];
            if (total && (uncited.state === 'running' || uncited.state === 'done')) {
                notes.push(this.t('Checked with {model}, against its general knowledge rather than a source. A finding is a reason to look for a source before changing anything.', { model }));
            }
            if (uncited.capped) {
                notes.push(this.t('Only the first {count} of {total} sentences with no citation were checked.', { count: total, total: uncited.total }));
            }
            if (uncited.state === 'done' && done < total) {
                notes.push(this.t('Stopped after {done} of {total} sentences.', { done, total }));
            }
            if (uncited.state === 'done' && unchecked.length) {
                notes.push(this.t(unchecked.length === 1 ? '{count} sentence with no citation could not be checked.' : '{count} sentences with no citation could not be checked.', { count: unchecked.length }));
            }
            const counts = this.uncitedCountsText(uncited);
            return notes.map(n => `<div class="sv-section-note">${this.escapeHtml(n)}</div>`).join('')
                + (findings.length ? `<div class="sv-rows">${findings.map(f => this.uncitedFindingHtml(f)).join('')}</div>` : '')
                + (counts ? `<div class="sv-section-note sv-uncited-counts">${this.escapeHtml(counts)}</div>` : '')
                + this.uncitedReadListHtml(uncited);
        }

        // What the check read and did, in numbers, so an editor can tell "the
        // model doubted nothing" from "there was little to read" or "the
        // calls failed". From uncitedSentences()'s `stats` and the run's
        // counts; empty before there is anything to say.
        uncitedCountsText(uncited) {
            const parts = [];
            const st = uncited.stats;
            if (st) {
                parts.push(this.t('Paragraphs read: {paragraphs}; sentences: {sentences} ({cited} with a citation, {uncited} without).', st));
                if (st.short || st.leadIns) {
                    parts.push(this.t('Left out: {short} too short, {leadIns} introducing a list or quotation.', st));
                }
            }
            if (uncited.state === 'done' && uncited.calls) {
                parts.push(this.t('Model calls: {calls} ({failed} failed); sentences flagged: {flagged}, shown: {shown}.', {
                    calls: uncited.calls,
                    failed: uncited.failedCalls || 0,
                    flagged: (uncited.findings || []).length + (uncited.dropped || 0),
                    shown: (uncited.findings || []).length,
                }));
            }
            return parts.join(' ');
        }

        // The sentences sent to the model, folded: the list an editor needs
        // to judge whether the rule picked the right ones.
        uncitedReadListHtml(uncited) {
            if (!uncited.sentences.length) return '';
            return `<details class="sv-sublist sv-uncited-read"><summary><span class="sv-chevron"></span><span class="sv-sublist-title">`
                + `${this.escapeHtml(this.t('Sentences checked ({count})', { count: uncited.sentences.length }))}</span></summary><ul>`
                + uncited.sentences.map(s => `<li>${this.escapeHtml(s.text)}${s.sectionTitle ? ` <span class="sv-lead-section">(${this.escapeHtml(s.sectionTitle)})</span>` : ''}</li>`).join('')
                + `</ul></details>`;
        }

        // A finding's row. The words the model doubts are in its details only
        // when they appear in the sentence verbatim, so every character shown
        // is the article's.
        uncitedFindingHtml(f) {
            const excerpt = f.excerpt && f.excerptStatus === QUOTE_STATUSES.EXACT
                ? `<div class="sv-finding-note">${this.escapeHtml(this.t('Doubted: “{text}”', { text: f.excerpt }))}</div>`
                : '';
            const section = f.sectionTitle
                ? `<div class="sv-finding-note">${this.escapeHtml(this.t('Section: {section}', { section: f.sectionTitle }))}</div>`
                : '';
            return this.findingHtml({
                classes: 'sv-uncited-finding verdict-partial',
                attrs: ` data-uncited-index="${Number(f.index)}"`,
                verdictHtml: this.verdictLabelHtml(this.t('No citation, may be wrong')),
                claim: f.text,
                comment: f.comments,
                details: excerpt + section,
            });
        }

        scrollToUncitedSentence(index) {
            const uncited = this.reportUncited;
            const sentence = uncited && uncited.sentences.find(s => s.index === index);
            const paragraph = sentence && uncited.paragraphs[sentence.paragraphIndex];
            const block = paragraph && paragraph.block;
            if (!block || !block.isConnected) return;
            block.scrollIntoView({ behavior: 'smooth', block: 'center' });
            this.clearHighlights();
            this.highlightSentence(block, sentence.text);
        }

        // The uncited-text phase of Verify All: core/uncited-check.js's
        // runUncitedCheck() on uncitedModel(), at its provider's pace. A failed call costs its sentences, counted as
        // unchecked. Not logged, like the lead check: the verification log
        // has no field for a sentence checked against no source.
        async runReportUncitedCheck(startTime) {
            const uncited = this.reportUncited;
            if (!uncited.sentences.length) {
                uncited.state = 'done';
                this.renderReportUncited();
                return;
            }
            const { provider, model } = uncited.model;
            const total = uncited.sentences.length;
            const phase = this.t('Checking uncited text');
            const delayBetweenCalls = provider === 'publicai' || provider.startsWith('liftwing') ? 3000 : 1000;
            uncited.state = 'running';
            uncited.done = 0;
            this.updateReportProgress(0, total, phase, startTime);
            this.renderReportUncited();
            // Every call's prompt and raw answer, for the console log at the
            // end: what to look at when the check finds nothing.
            const callLog = [];
            uncited.failedCalls = 0;
            const callModel = async (systemPrompt, userContent) => {
                const entry = { userContent, answer: null, error: null };
                callLog.push(entry);
                try {
                    const response = await callProviderAPI(provider, {
                        apiKey: this.apiKeyFor(provider),
                        model,
                        systemPrompt,
                        userContent,
                        maxTokens: groupMaxTokens(provider),
                        ...this.llmRouterConfigOverrides(provider)
                    });
                    entry.answer = response && response.text;
                    return response;
                } catch (e) {
                    entry.error = e && e.message ? e.message : String(e);
                    throw e;
                }
            };
            let run = null;
            try {
                run = await runUncitedCheck({ uncited, articleTitle: this.reportArticleTitle() }, {
                    callModel,
                    systemPrompt: withUncitedCommentLanguage(generateUncitedSystemPrompt(), { lang: this.lang, articleLangCode: this.articleLangCode }),
                    chunkSize: uncitedChunkSize(provider),
                    retry: { maxRetries: 4, minBackoffMs: 5000, maxBackoffMs: 30000, jitterMs: 0, shouldAbort: () => this.reportCancelled },
                    pause: () => new Promise(r => setTimeout(r, delayBetweenCalls)),
                    shouldAbort: () => this.reportCancelled,
                    onChunkError: e => {
                        uncited.failedCalls++;
                        console.warn('[Verifier] Uncited-text check call failed:', e);
                        return 'error';
                    },
                    onChunk: done => {
                        uncited.done = done;
                        this.updateReportProgress(done, total, phase, startTime);
                        this.renderReportUncited();
                    }
                });
            } catch (e) {
                console.warn('[Verifier] Uncited-text check failed:', e);
            }
            if (run) {
                uncited.findings = run.findings;
                uncited.unchecked = run.unchecked;
                uncited.dropped = run.dropped;
                uncited.calls = run.calls;
                uncited.done = run.checked + run.unchecked.length;
                this.reportTokenUsage.input += run.usage.input || 0;
                this.reportTokenUsage.output += run.usage.output || 0;
            }
            this.logUncitedRun(uncited, callLog);
            uncited.state = 'done';
            this.renderReportUncited();
            this.renderReportSummary();
        }

        // The run, in the browser console, folded: the counts, the sentences
        // sent, and each call's prompt and raw answer. Not the Worker log,
        // which has no field for a sentence checked against no source.
        logUncitedRun(uncited, callLog) {
            try {
                console.groupCollapsed(`[Verifier] Uncited-text check: ${uncited.sentences.length} sentences, `
                    + `${callLog.length} calls, ${(uncited.findings || []).length} shown (${uncited.model.name})`);
                console.log('counts', { ...(uncited.stats || {}), capped: uncited.capped, checked: uncited.done, unchecked: (uncited.unchecked || []).length, failedCalls: uncited.failedCalls, flagged: (uncited.findings || []).length + (uncited.dropped || 0) });
                console.log('sentences', uncited.sentences.map(s => s.text));
                callLog.forEach((c, i) => {
                    console.groupCollapsed(`call ${i + 1}: ${c.error ? `failed: ${c.error}` : (c.answer || '').slice(0, 80)}`);
                    console.log('prompt', c.userContent);
                    console.log('answer', c.error ? `(failed) ${c.error}` : c.answer);
                    console.groupEnd();
                });
                console.log('findings', uncited.findings);
                console.groupEnd();
            } catch (e) { /* a console without groups: nothing to log */ }
        }

        // The knowledge-check phase of Verify All: core/knowledge-check.js's
        // runKnowledgeCheck() over every flagged report unit's claim, on the
        // uncited check's model (uncitedModel()), in calls of several claims.
        // The model sees the claim, the article's title and opening, and the
        // paragraph before the claim: never the source, verdict or comment.
        // A doubted unit gets a small "?" and sorts first within its severity
        // tier; a not-doubted one is left exactly as it was. Not logged and not
        // exported, like the uncited check: the Worker has no field for it.
        async runReportKnowledgeCheck(startTime) {
            const units = this.getCountedReportUnits().filter(u => needsSeverity(u) && u.claimText);
            if (units.length === 0) return;
            const { provider, model, name } = this.uncitedModel();
            const delayBetweenCalls = provider === 'publicai' || provider.startsWith('liftwing') ? 3000 : 1000;
            const phase = this.t('Checking flagged claims against general knowledge');
            const root = document.getElementById('mw-content-text');
            // One pass over the article for every unit's section and paragraph.
            const contexts = units.map(u => ({ refElement: u.refElement }));
            if (root) attachArticleContext(contexts, root);
            const claims = units.map((u, i) => ({
                key: i,
                claimText: u.claimText,
                sectionTitle: contexts[i].sectionTitle ?? null,
                paragraphText: contexts[i].paragraphText ?? null,
            }));
            this.updateReportProgress(0, units.length, phase, startTime);
            const callModel = (systemPrompt, userContent) => callProviderAPI(provider, {
                apiKey: this.apiKeyFor(provider),
                model,
                systemPrompt,
                userContent,
                maxTokens: groupMaxTokens(provider),
                ...this.llmRouterConfigOverrides(provider)
            });
            let run = null;
            try {
                run = await runKnowledgeCheck({ claims, articleTitle: this.reportArticleTitle(), opening: this.articleUncited().opening }, {
                    callModel,
                    systemPrompt: withUncitedCommentLanguage(generateUncitedSystemPrompt(), { lang: this.lang, articleLangCode: this.articleLangCode }),
                    chunkSize: uncitedChunkSize(provider),
                    retry: { maxRetries: 4, minBackoffMs: 5000, maxBackoffMs: 30000, jitterMs: 0, shouldAbort: () => this.reportCancelled },
                    pause: () => new Promise(r => setTimeout(r, delayBetweenCalls)),
                    shouldAbort: () => this.reportCancelled,
                    onChunkError: e => {
                        console.warn('[Verifier] Knowledge check call failed:', e);
                        return 'error';
                    },
                    onChunk: done => this.updateReportProgress(done, units.length, phase, startTime)
                });
            } catch (e) {
                console.warn('[Verifier] Knowledge check failed:', e);
            }
            if (run) {
                this.reportTokenUsage.input += run.usage.input || 0;
                this.reportTokenUsage.output += run.usage.output || 0;
                units.forEach((unit, i) => {
                    const result = run.results.get(i);
                    if (!result) return;
                    unit.knowledge = result;
                    this.renderReportKnowledge(unit);
                });
                try {
                    console.groupCollapsed(`[Verifier] Knowledge check: ${units.length} flagged claims, ${run.calls} calls (${name})`);
                    console.log('results', units.map(u => ({ citation: u.citationNumber, claim: u.claimText, ...(u.knowledge || {}) })));
                    console.groupEnd();
                } catch (e) { /* a console without groups: nothing to log */ }
            }
            this.applyReportSort();
            this.renderReportSummary();
        }

        // Puts a doubted unit's result on its card: a small "?" at the end of
        // the head line, beside the details toggle, and the model's comment
        // in the details, said to be the model's own knowledge. A sign and
        // not a label such as "Likely wrong", because the doubt is unchecked
        // and has been wrong about as often as right; it sits away from the
        // verdict so it can't be read as doubting the verdict. Never offered
        // as an edit. A not-doubted or unchecked unit's card is left as it
        // is. Also marks the top-level block applyReportSort() moves.
        renderReportKnowledge(unit) {
            if (!isKnowledgeDoubted(unit.knowledge)) return;
            const host = this.reportCardEls.get(unit);
            if (!host) return;
            const card = host.classList.contains('sv-finding') ? host : host.closest('.sv-finding');
            const container = host === card ? host.querySelector(':scope > .sv-finding-details') : host;
            if (container && unit.knowledge.comment) {
                let slot = container.querySelector(':scope > .sv-knowledge-slot');
                if (!slot) {
                    slot = document.createElement('div');
                    slot.className = 'sv-knowledge-slot sv-knowledge-note';
                    container.insertBefore(slot, container.querySelector(':scope > .sv-finding-actions'));
                }
                slot.textContent = this.t('Without reading the source, the model believes: {comment}', { comment: unit.knowledge.comment });
            }
            const head = card && card.querySelector(':scope > .sv-finding-head');
            if (head && !head.querySelector(':scope > .sv-knowledge-sign')) {
                const sign = document.createElement('span');
                const label = this.t('Without reading the source, the model doubts this claim');
                sign.className = 'sv-knowledge-sign';
                sign.setAttribute('role', 'img');
                sign.setAttribute('aria-label', label);
                sign.title = label;
                sign.textContent = '?';
                head.insertBefore(sign, head.querySelector(':scope > .sv-finding-toggle'));
            }
            const block = host.closest('.verifier-report-card, .verifier-report-group');
            if (block) block.dataset.knowledgeDoubted = '1';
        }

        getReportUnits() {
            return mergeReportUnits(this.reportResults, this.reportGroupResults);
        }

        // ========================================
        // SAVED REPORTS (core/saved-reports.js, core/report-store.js)
        // ========================================
        // A Verify All run's two exported texts, kept in this browser as the
        // run goes: the leave-page prompt protects a run, nothing else
        // protected a finished report. Always on, with no setting; retention
        // (selectSavedReportsForEviction()) bounds what is kept. Every storage
        // call resolves, so a failure costs the saved copy, never the report.

        browserIndexedDB() {
            try {
                return typeof indexedDB !== 'undefined' ? indexedDB : null;
            } catch (e) {
                // Blocked site data can make the getter itself throw.
                return null;
            }
        }

        savedReportIdentity() {
            try {
                return {
                    userId: mw.config.get('wgUserId') ?? null,
                    wiki: mw.config.get('wgDBname') || '',
                    pageId: Number(mw.config.get('wgArticleId')) || 0,
                    title: mw.config.get('wgPageName') || '',
                };
            } catch (e) {
                return null;
            }
        }

        // Starts saving this run. A check run alone (the lead's, or the
        // uncited text's) is not saved: its exports hold no citations.
        beginSavedReport({ total, noCitations }) {
            if (this.savedRun && this.savedRun.timer) clearTimeout(this.savedRun.timer);
            this.savedRun = null;
            if (noCitations) return;
            const identity = this.savedReportIdentity();
            if (!identity || !identity.pageId) return;
            const run = {
                ...identity,
                runId: newCheckId(),
                revisionId: this.reportRevisionId,
                startedAt: Date.now(),
                total,
                timer: null,
                stopped: false,
                finished: false,
                quotaRetried: false,
                releaseLock: null,
            };
            this.savedRun = run;
            // Held while the run goes, so another tab can tell a run still
            // going from one whose page was closed (deriveSavedStatus()).
            try {
                if (typeof navigator !== 'undefined' && navigator.locks && navigator.locks.request) {
                    navigator.locks.request(savedRunLockName(run.runId), () => run.finished
                        ? Promise.resolve()
                        : new Promise(resolve => { run.releaseLock = resolve; })).catch(() => {});
                }
            } catch (e) {}
            if (!this.savedReportPagehide) {
                this.savedReportPagehide = () => this.flushReportSave();
                window.addEventListener('pagehide', this.savedReportPagehide);
            }
            this.flushReportSave();
        }

        // Coalesces the per-row saves: at most one write every 2 s.
        scheduleReportSave() {
            const run = this.savedRun;
            if (!run || run.stopped || run.timer) return;
            run.timer = setTimeout(() => {
                run.timer = null;
                this.flushReportSave();
            }, 2000);
        }

        savedReportCounts() {
            const flagged = this.getCountedReportUnits()
                .filter(u => u.verdict === 'NOT SUPPORTED' || u.verdict === 'PARTIALLY SUPPORTED').length;
            return { done: this.reportResults.length, total: this.savedRun ? this.savedRun.total : this.reportResults.length, flagged };
        }

        // The two exports as they stand. Mid-run they are written as if the
        // run had been interrupted here, which is what they will be if the
        // page goes now; the run's last save replaces them.
        savedReportTexts(running) {
            const stopped = this.reportStopped;
            const done = this.reportResults.length;
            const total = this.savedRun ? this.savedRun.total : done;
            if (running && done < total) this.reportStopped = { done, total, interrupted: true };
            try {
                return { wikitext: this.generateWikitextReport(), plainText: this.generatePlainTextReport() };
            } finally {
                this.reportStopped = stopped;
            }
        }

        // Writes the current run's record. Writes of one run go one at a
        // time, in order, so the run's last save is the one that stays.
        // Resolves to the record, or to null when nothing was saved.
        flushReportSave(status = SAVED_REPORT_STATUSES.RUNNING) {
            const run = this.savedRun;
            if (!run || run.stopped) return Promise.resolve(null);
            if (run.timer) {
                clearTimeout(run.timer);
                run.timer = null;
            }
            run.writing = (run.writing || Promise.resolve()).then(() => this.writeSavedRun(run, status));
            return run.writing;
        }

        async writeSavedRun(run, status) {
            if (run.stopped) return null;
            let record;
            try {
                record = buildSavedReport({
                    runId: run.runId,
                    userId: run.userId,
                    wiki: run.wiki,
                    pageId: run.pageId,
                    title: run.title,
                    revisionId: run.revisionId,
                    startedAt: run.startedAt,
                    updatedAt: Date.now(),
                    status,
                    counts: this.savedReportCounts(),
                    uiLang: this.lang,
                    ...this.savedReportTexts(status === SAVED_REPORT_STATUSES.RUNNING),
                });
            } catch (e) {
                console.warn('[Verifier] Could not build the saved report:', e);
                return null;
            }
            let result = await this.reportStore.put(record);
            if (!result.ok && result.error && result.error.name === 'QuotaExceededError' && !run.quotaRetried) {
                run.quotaRetried = true;
                await this.pruneSavedReports();
                result = await this.reportStore.put(record);
            }
            if (result.ok) return record;
            run.stopped = true;
            // No storage at all (a private window) is not worth a notice on
            // every run; a store that exists but refused the write is.
            if (!result.cleared && await this.reportStore.available()) {
                mw.notify(this.t('This report could not be saved in the browser.'), { type: 'warn', autoHide: true });
            }
            return null;
        }

        // The run's last save, then the clear-out: earlier reports of the
        // same revision, and whatever retention says.
        async finishSavedReport(status) {
            const run = this.savedRun;
            if (!run) return;
            const record = await this.flushReportSave(status);
            run.stopped = true;
            run.finished = true;
            if (run.releaseLock) run.releaseLock();
            if (record) {
                const alive = await this.aliveSavedRunIds();
                const replace = savedReportsToReplace(await this.reportStore.list(), record, { aliveRunIds: alive });
                if (replace.length) await this.reportStore.delete(replace);
                await this.pruneSavedReports();
            }
            this.renderSavedReports();
        }

        // The run ids whose run lock is held, or null without the Locks API.
        async aliveSavedRunIds() {
            try {
                if (typeof navigator === 'undefined' || !navigator.locks || !navigator.locks.query) return null;
                const { held = [] } = await navigator.locks.query();
                const prefix = savedRunLockName('');
                return new Set(held.map(l => l && l.name).filter(n => n && n.startsWith(prefix)).map(n => n.slice(prefix.length)));
            } catch (e) {
                return null;
            }
        }

        async pruneSavedReports() {
            const ids = selectSavedReportsForEviction(await this.reportStore.list(), { aliveRunIds: await this.aliveSavedRunIds() });
            if (ids.length) await this.reportStore.delete(ids);
        }

        formatSavedTime(ms) {
            try {
                return new Intl.DateTimeFormat(this.lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
            } catch (e) {
                return new Date(ms).toLocaleString();
            }
        }

        // "Previous reports" in the main view: this article's saved reports,
        // newest first, each with the report bar's own Copy report menu.
        async renderSavedReports() {
            const el = document.getElementById('verifier-saved-reports');
            if (!el) return;
            const identity = this.savedReportIdentity();
            let reports = [];
            if (identity && identity.pageId) {
                const rows = await this.reportStore.listForPage(identity.pageId);
                const alive = await this.aliveSavedRunIds();
                // This tab's own run, while it goes, is the live report.
                const own = this.reportRunning && this.savedRun ? this.savedRun.runId : null;
                reports = savedReportsForPage(rows, identity)
                    .filter(r => r.runId !== own)
                    .map(record => ({ record, status: deriveSavedStatus(record, { aliveRunIds: alive }) }));
            }
            this.savedReportList = reports;
            if (!reports.length) {
                el.innerHTML = '';
                return;
            }
            el.innerHTML = `<div class="sv-saved-title">${this.escapeHtml(this.t('Previous reports'))}</div>`
                + `<div class="sv-saved-note">${this.escapeHtml(this.t('Saved in this browser only. Nothing is stored on the wiki.'))}</div>`
                + reports.map(({ record, status }) => this.savedReportItemHtml(record, status)).join('');
        }

        savedReportItemHtml(record, status) {
            const time = this.formatSavedTime(record.updatedAt);
            const when = record.revisionId == null
                ? time
                : record.revisionId === this.getArticleRevisionId()
                    ? this.t('{time} · this revision', { time })
                    : this.t('{time} · revision {rev}', { time, rev: String(record.revisionId) });
            const { done, total, flagged } = record.counts || {};
            let counts;
            if (status === SAVED_REPORT_STATUSES.RUNNING) {
                counts = this.t('In progress in another tab');
            } else if (done < total) {
                counts = this.t('{done} of {total} citations checked, {flagged} flagged', { done, total, flagged });
            } else {
                counts = this.t(done === 1 ? '{count} citation checked, {flagged} flagged' : '{count} citations checked, {flagged} flagged', { count: done, flagged });
            }
            if (status === SAVED_REPORT_STATUSES.INTERRUPTED) counts += ` · ${this.t('Interrupted')}`;
            return `<div class="sv-saved-report" data-run-id="${this.escapeHtml(record.runId)}">`
                + `<div class="sv-saved-text"><div class="sv-saved-when">${this.escapeHtml(when)}</div>`
                + `<div class="sv-saved-counts">${this.escapeHtml(counts)}</div></div>`
                + `<details class="sv-menu sv-saved-copy"><summary class="sv-btn">${this.escapeHtml(this.t('Copy report'))}<span class="sv-chevron"></span></summary>`
                + `<div class="sv-menu-list"><button type="button" data-format="wikitext">${this.escapeHtml(this.t('Wikitext'))}</button>`
                + `<button type="button" data-format="plaintext">${this.escapeHtml(this.t('Plain text'))}</button></div></details></div>`;
        }

        // Copy report on a saved report does what it does on the live one:
        // the text goes to the clipboard.
        attachSavedReportHandlers() {
            const el = document.getElementById('verifier-saved-reports');
            if (!el) return;
            const closeMenus = (except) => el.querySelectorAll('.sv-menu[open]').forEach(m => { if (m !== except) m.open = false; });
            el.addEventListener('click', (e) => {
                const summary = e.target.closest('.sv-menu > summary');
                if (summary) closeMenus(summary.parentElement);
                const item = e.target.closest('[data-format]');
                if (!item) return;
                const runId = item.closest('[data-run-id]')?.dataset.runId;
                const entry = this.savedReportList.find(x => x.record.runId === runId);
                closeMenus(null);
                if (!entry) return;
                this.copyTextToClipboard(item.dataset.format === 'wikitext' ? entry.record.wikitext : entry.record.plainText);
            });
            el.addEventListener('keydown', (e) => {
                if (e.key !== 'Escape') return;
                const open = e.target.closest('.sv-menu[open]');
                if (!open) return;
                open.open = false;
                open.querySelector('summary').focus();
            });
            document.addEventListener('click', (e) => {
                if (!el.contains(e.target)) closeMenus(null);
            });
            // Another tab may have saved or finished a report meanwhile.
            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible' && !this.reportMode && !this.settingsOpen) this.renderSavedReports();
            });
        }

        // Ask before the tab is closed, reloaded or navigated away while a
        // Verify All run is going: nothing of a report survives the page, so
        // leaving mid-run throws away every call made so far. The browser
        // shows its own wording (custom text is ignored). Attached only while
        // a run is going, and released on Stop: a finished report's Edit
        // section links shouldn't ask every time.
        setLeaveGuard(on) {
            if (on && !this.leaveGuard) {
                this.leaveGuard = (e) => {
                    e.preventDefault();
                    e.returnValue = '';
                    return '';
                };
                window.addEventListener('beforeunload', this.leaveGuard);
            } else if (!on && this.leaveGuard) {
                window.removeEventListener('beforeunload', this.leaveGuard);
                this.leaveGuard = null;
            }
        }

        // `leadOnly`: the lead check alone, as a report with no citation
        // rows. `uncitedOnly`: the uncited-text check alone, whatever its
        // setting says (the quiet link under that setting), for an editor
        // looking at what it reads and finds without a full run.
        async verifyAllCitations({ leadOnly = false, uncitedOnly = false } = {}) {
            const noCitations = leadOnly || uncitedOnly;
            const lead = this.leadCheckEnabled && !uncitedOnly ? this.articleLead() : null;
            const uncited = uncitedOnly || (this.uncitedCheckEnabled && !leadOnly) ? this.articleUncited() : null;
            if (leadOnly && !lead) {
                mw.notify(this.t('This article has no body to check the lead against.'), { type: 'warn', autoHide: true });
                return;
            }
            const citations = noCitations ? [] : this.collectAllCitations();
            if (!noCitations && citations.length === 0) {
                mw.notify(this.t('No citations found on this page.'), { type: 'warn', autoHide: true });
                return;
            }
            markLeadCitations(citations, document.getElementById('mw-content-text'));

            // Estimate time and show confirmation. Adjacent citations that
            // share a claim get one extra "collective" LLM call per group (in
            // addition to the per-source calls), so account for those.
            // Skipped citations (claim too short to check) get a row in the
            // report but no fetch or model call, so they stay out of the
            // estimate and the collective-check count. The lead check sends a
            // few sentences per call, each with the whole body, so its calls
            // take about twice a citation's. The uncited-text check's calls
            // carry a few paragraphs and get a short answer, on their own
            // model's pace. The severity pass is left out: how many citations
            // get flagged isn't known until the run ends.
            const checkable = citations.filter(c => !c.skipReason);
            const multiGroupCount = new Set(checkable.filter(c => c.groupSize > 1).map(c => c.groupId)).size;
            const leadCalls = lead ? Math.ceil(lead.sentences.length / leadChunkSize(this.currentProvider)) : 0;
            const uncitedCalls = uncited ? Math.ceil(uncited.sentences.length / uncitedChunkSize(this.uncitedModel().provider)) : 0;
            const estimatedSeconds = checkable.length * 7 + multiGroupCount * 8 + leadCalls * 15 + uncitedCalls * 10;
            const estimatedMinutes = Math.max(1, Math.ceil(estimatedSeconds / 60));

            const confirmed = await new Promise(resolve => {
                OO.ui.confirm(this.t(
                    estimatedMinutes > 1
                        ? 'Estimated time: ~{minutes} minutes.\n\nContinue?'
                        : 'Estimated time: ~{minutes} minute.\n\nContinue?',
                    { minutes: estimatedMinutes }
                )).done(result => resolve(result));
            });
            if (!confirmed) return;

            // Setup
            this.reportMode = true;
            this.reportRunning = true;
            this.reportCancelled = false;
            this.setLeaveGuard(true);
            this.reportResults = [];
            // Collective (multi-source) verdicts for adjacent-citation groups,
            // keyed by groupId. Kept separate from reportResults (which stays
            // per-source for the debug rows); getReportUnits() merges them.
            this.reportGroupResults = new Map();
            this.sourceCache = new Map();
            this.reportTokenUsage = { input: 0, output: 0 };
            this.hasReport = true;
            this.reportRevisionId = this.getArticleRevisionId();
            // The exports name the model that made the verdicts, not whichever
            // one is selected when Copy report is clicked.
            this.reportProvider = this.currentProvider;
            this.reportSeverity = this.severityEnabled;
            this.reportKnowledge = this.knowledgeCheckEnabled && !noCitations;
            this.severityInputs = new Map();
            this.reportCardEls = new Map();
            this.reportDocOrder = 0;
            if (this.reportSeverity) {
                attachArticleContext(citations, document.getElementById('mw-content-text'));
            }
            // The lead check's state for this report, or null when it doesn't
            // run. Fixed for the run: demotion asks this, not the setting.
            this.reportLead = lead
                ? { sentences: lead.sentences, body: lead.body, results: [], state: 'pending', bodyTruncated: lead.body.truncated }
                : null;
            this.reportLeadOnly = leadOnly;
            this.reportUncitedOnly = uncitedOnly;
            // The uncited-text check's state for this report, or null when it
            // doesn't run. Its provider is fixed for the run, like the lead's.
            this.reportUncited = uncited
                ? { ...uncited, model: this.uncitedModel(), findings: [], unchecked: [], done: 0, state: 'pending' }
                : null;

            this.showReportView();
            this.reportStopped = null;
            this.reportDurationMs = 0;
            this.beginSavedReport({ total: citations.length, noCitations });
            document.getElementById('verifier-report-results').innerHTML = '';
            document.getElementById('verifier-report-summary').innerHTML = '';
            document.getElementById('verifier-report-meta').innerHTML = '';
            document.getElementById('verifier-report-phase').textContent = '';
            // A check run alone has no citations to show.
            const citationsSection = document.getElementById('verifier-report-citations');
            citationsSection.hidden = noCitations;
            citationsSection.open = true;
            this.renderReportBar();
            this.resetReportLead();
            this.resetReportUncited();
            this.applyReportFilters();
            this.updateButtonVisibility();

            const startTime = Date.now();
            const useProxy = this.currentProvider === 'publicai' || this.currentProvider.startsWith('liftwing');
            const delayBetweenCalls = useProxy ? 3000 : 1000;

            // Progress counts every LLM step: one per citation, plus one
            // collective check per adjacent group. `completed` tracks finished
            // steps so the bar/ETA stay sensible across both phases.
            const progressTotal = citations.length + multiGroupCount;
            let completed = 0;

            for (let i = 0; i < citations.length; i++) {
                if (this.reportCancelled) break;

                const citation = citations[i];
                this.updateReportProgress(completed, progressTotal, this.t('Checking citation [{num}]', { num: citation.citationNumber }), startTime);

                let result;

                if (citation.skipReason) {
                    // Nothing checkable before the citation: record it so it
                    // is visible in the report, but never fetch or call a
                    // model, and don't log it — no verdict was produced.
                    result = {
                        citationNumber: citation.citationNumber,
                        claimText: citation.claimText,
                        url: citation.url || null,
                        refElement: citation.refElement,
                        verdict: SKIPPED_VERDICT,
                        support_score: null,
                        reason_type: citation.skipReason,
                        comments: this.t('The text before this citation is too short to check as a claim.'),
                        truncated: false
                    };
                } else if (!citation.url) {
                    // No URL found
                    result = {
                        citationNumber: citation.citationNumber,
                        claimText: citation.claimText,
                        url: null,
                        refElement: citation.refElement,
                        verdict: 'SOURCE UNAVAILABLE',
                        support_score: 0,
                        comments: this.t('No URL found in reference'),
                        truncated: false
                    };
                } else {
                    // Fetch source if not cached. Cache value is always the
                    // full { content, error, status } shape so retries on the
                    // same URL preserve the diagnostic for the comments cell.
                    const cacheKey = citation.pageNum ? `${citation.url}|page=${citation.pageNum}` : citation.url;

                    if (!this.sourceCache.has(cacheKey)) {
                        this.updateReportProgress(completed, progressTotal, this.t('Fetching source for [{num}]', { num: citation.citationNumber }), startTime);
                        try {
                            const fetchResult = await this.fetchSourceContent(citation.url, citation.pageNum);
                            this.sourceCache.set(cacheKey, fetchResult);
                        } catch (e) {
                            this.sourceCache.set(cacheKey, { content: null, error: e?.message || 'fetch threw', status: null });
                        }
                        // Rate limit delay after fetch
                        if (!this.reportCancelled) {
                            await new Promise(r => setTimeout(r, delayBetweenCalls));
                        }
                    }

                    if (this.reportCancelled) break;

                    const fetchResult = this.sourceCache.get(cacheKey) || { content: null, error: null, status: null };
                    const sourceContent = fetchResult.content;

                    if (!sourceContent) {
                        const statusPart = fetchResult.status != null ? `HTTP ${fetchResult.status}` : null;
                        const reasonPart = fetchResult.error || this.t('Could not fetch source content');
                        const comments = statusPart ? `${statusPart}: ${reasonPart}` : reasonPart;
                        result = {
                            citationNumber: citation.citationNumber,
                            claimText: citation.claimText,
                            url: citation.url,
                            refElement: citation.refElement,
                            verdict: 'SOURCE UNAVAILABLE',
                            support_score: 0,
                            comments,
                            truncated: false
                        };
                        // Logged like any other verdict: the user sees it and
                        // may well want to tell us the source is actually fine.
                        try {
                            result.checkId = this.logVerification(result, {
                                citationNumber: citation.citationNumber,
                                sourceUrl: citation.url,
                                claimText: citation.claimText,
                            });
                        } catch (e) {}
                    } else {
                        const sourceTruncated = sourceContent.includes('\nTruncated: true');
                        // Verify via LLM. Retry transient failures (429 + 5xx +
                        // network) through the shared core/retry.js helper —
                        // pre-consolidation, this path only retried on 429 and
                        // surfaced 5xx as a hard ERROR even though the benchmark
                        // would have recovered. The [5s, 10s, 20s] backoff curve
                        // is preserved via minBackoffMs/jitterMs, and Cancel
                        // still short-circuits via shouldAbort.
                        this.updateReportProgress(completed, progressTotal, this.t('Verifying citation [{num}]', { num: citation.citationNumber }), startTime);
                        try {
                            const apiResult = await withRetry(
                                () => this.callProviderAPI(citation.claimText, sourceContent, {
                                    citation: citation.referenceText,
                                    sourceUrl: citation.url,
                                }),
                                {
                                    maxRetries: 4,
                                    minBackoffMs: 5000,
                                    maxBackoffMs: 30000,
                                    jitterMs: 0,
                                    shouldAbort: () => this.reportCancelled,
                                    onAttemptFailed: ({ backoff, willRetry }) => {
                                        if (willRetry) {
                                            this.updateReportProgress(
                                                completed, progressTotal,
                                                this.t('Rate limited, retrying in {secs}s...', { secs: Math.round(backoff / 1000) }),
                                                startTime
                                            );
                                        }
                                    },
                                }
                            );
                            const parsed = this.parseVerificationResult(apiResult.text);
                            this.reportTokenUsage.input += apiResult.usage.input;
                            this.reportTokenUsage.output += apiResult.usage.output;
                            const quoteView = this.buildQuoteView(parsed, sourceContent);
                            result = {
                                citationNumber: citation.citationNumber,
                                claimText: citation.claimText,
                                url: citation.url,
                                refElement: citation.refElement,
                                verdict: parsed.verdict,
                                support_score: parsed.support_score,
                                comments: parsed.comments,
                                reason_type: parsed.reason_type,
                                sourceQuote: quoteView.quote,
                                quoteDisplay: quoteView.display,
                                quoteVerified: quoteView.verified,
                                quoteStatus: quoteView.status,
                                truncated: sourceTruncated
                            };
                            if (this.reportSeverity) {
                                this.severityInputs.set(result, {
                                    claimText: citation.claimText,
                                    sourceInfo: sourceContent,
                                    sourceTruncated,
                                    sectionTitle: citation.sectionTitle,
                                    paragraphText: citation.paragraphText
                                });
                            }

                            // Fire-and-forget logging
                            try {
                                result.checkId = this.logVerification(parsed, {
                                    citationNumber: citation.citationNumber,
                                    sourceUrl: citation.url,
                                    claimText: citation.claimText,
                                    sourceInfo: sourceContent,
                                });
                            } catch (e) {}
                        } catch (e) {
                            result = {
                                citationNumber: citation.citationNumber,
                                claimText: citation.claimText,
                                url: citation.url,
                                refElement: citation.refElement,
                                verdict: 'ERROR',
                                support_score: null,
                                comments: e.message,
                                truncated: sourceTruncated
                            };
                        }

                        // Rate limit delay after LLM call
                        if (!this.reportCancelled && i < citations.length - 1) {
                            await new Promise(r => setTimeout(r, delayBetweenCalls));
                        }
                    }
                }

                if (result) {
                    // Carry the group metadata from the citation onto the
                    // result so the renderer and the wikitext exporter can
                    // cluster sibling citations without re-deriving groups.
                    result.groupId = citation.groupId;
                    result.groupSize = citation.groupSize;
                    result.groupIndex = citation.groupIndex;
                    result.groupCitationNumbers = citation.groupCitationNumbers;
                    // Snapshot the provider/model used for this row so that
                    // feedback submitted later stays accurate even if the user
                    // switches providers after the report runs.
                    const providerConfig = this.providers[this.currentProvider] || {};
                    result.providerName = providerConfig.name || this.currentProvider || '';
                    result.model = providerConfig.model || '';
                    result.inLead = Boolean(citation.inLead);
                    result.leadDemoted = this.demotesInReport(result);
                    this.reportResults.push(result);
                    this.renderReportCard(result, this.reportResults.length - 1);
                    this.renderReportSummary();
                    this.applyReportFilters();
                    this.scheduleReportSave();
                }

                completed++;

                // When this citation closes an adjacent-citation group, run the
                // collective check: the whole group's sources are cached by now
                // (group members are contiguous and processed in order), so we
                // assemble them and ask for a single verdict over the combination.
                if (isGroupClose(citation) && citation.skipReason) {
                    // A group shares one claim, so every member was skipped
                    // and has its own SKIPPED row; there is nothing to
                    // combine. The placeholder makes getReportUnits() list
                    // those member rows rather than omit the group.
                    this.reportGroupResults.set(citation.groupId, { skipped: true, groupId: citation.groupId });
                    this.hideGroupCollectiveSlot(citation.groupId);
                    this.renderReportSummary();
                    this.applyReportFilters();
                } else if (isGroupClose(citation) && !this.reportCancelled) {
                    const groupToken = (citation.groupCitationNumbers || []).map(n => `[${n}]`).join('');
                    this.updateReportProgress(completed, progressTotal, this.t('Checking combined sources {token}', { token: groupToken }), startTime);
                    await this.verifyGroupCollective(citation, citations, startTime, delayBetweenCalls, completed, progressTotal);
                    completed++;
                }
            }

            // A Stop during ranking leaves every verdict in place, so the run
            // still reports as completed; only a Stop before then is a cancel.
            const cancelledVerdicts = this.reportCancelled;
            if (this.reportLead && !cancelledVerdicts) {
                await this.runReportLeadCheck(delayBetweenCalls, startTime);
            }
            if (this.reportUncited && !this.reportCancelled) {
                await this.runReportUncitedCheck(startTime);
            }
            if (this.reportKnowledge && !this.reportCancelled) {
                await this.runReportKnowledgeCheck(startTime);
            }
            if (this.reportSeverity && !this.reportCancelled) {
                await this.rankReportBySeverity(delayBetweenCalls);
            }

            // Finalize
            this.reportRunning = false;
            this.setLeaveGuard(false);
            if (this.reportLead && this.reportLead.state === 'pending') {
                this.reportLead.state = 'stopped';
                this.renderReportLead();
            }
            if (this.reportUncited && this.reportUncited.state === 'pending') {
                this.reportUncited.state = 'stopped';
                this.renderReportUncited();
            }
            // What the run was, for the report to say once: where a stopped
            // run stopped (the citations' section), how long it took (the
            // footer).
            this.reportStopped = cancelledVerdicts && !noCitations
                ? { done: this.reportResults.length, total: citations.length }
                : null;
            this.reportDurationMs = Date.now() - startTime;
            this.renderReportBar();
            this.renderReportSummary();
            this.updateButtonVisibility();
            this.finishSavedReport(this.reportStopped ? SAVED_REPORT_STATUSES.STOPPED : SAVED_REPORT_STATUSES.COMPLETE);
        }

        findSectionNumber(refElement) {
            const el = refElement || this.activeRefElement;
            if (!el) return 0;
            // core/sections.js: reads the index off the heading's own [edit]
            // link instead of counting headings, which drifts on legacy skins'
            // "Contents" <h2> and on transcluded headings.
            return findSectionNumber(el, document);
        }

        // The section index read off the page is only right for the revision
        // on screen, and the edit form always opens the latest one. When the
        // article was edited since it was loaded (a section added above this
        // one, say), find the same heading by its anchor in the latest
        // revision's section list. Null when that can't be decided: the
        // caller keeps the link's own href.
        async currentSectionNumber(refElement) {
            const { index, anchor } = findSection(refElement || this.activeRefElement, document);
            const shown = mw.config.get('wgRevisionId');
            const data = await new mw.Api().get({
                action: 'parse',
                page: mw.config.get('wgPageName'),
                prop: 'sections|revid',
                formatversion: 2,
            });
            const parsed = data && data.parse;
            if (!parsed) return null;
            if (shown && parsed.revid === shown) return index;
            if (index === 0) return 0;
            // Renamed or removed heading: edit the whole page rather than a
            // section that merely has this one's old number.
            const current = sectionIndexForAnchor(parsed.sections, anchor);
            return current === null ? 0 : current;
        }

        // Opens the edit form at the section's index in the latest revision.
        // The tab is opened synchronously, inside the click, so a popup
        // blocker lets it through; its URL is set once the lookup returns.
        bindEditLink(link, refElement) {
            if (!link) return;
            link.addEventListener('click', (event) => {
                if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
                const tab = window.open('', '_blank');
                if (!tab) return; // Blocked anyway: follow the href.
                event.preventDefault();
                tab.opener = null;
                const fallback = link.href;
                this.currentSectionNumber(refElement)
                    .then(section => {
                        tab.location.href = section === null ? fallback : this.buildEditUrl(refElement, section);
                    })
                    .catch(() => { tab.location.href = fallback; });
            });
        }

        buildEditUrl(refElement, sectionOverride = null) {
            const title = mw.config.get('wgPageName');
            const section = sectionOverride === null ? this.findSectionNumber(refElement) : sectionOverride;
            // Goes into the wiki's edit-summary box, so it follows the UI
            // language like the rest of the interface. The link target stays
            // pointing at the English user page — that is where the script
            // lives — and the tool's name is left untranslated, matching how
            // the exported report credits it.
            const summary = this.t('source does not support claim (checked with [[User:Alaexis/AI_Source_Verification|Source Verifier]])');

            const params = { action: 'edit', summary: summary };
            if (section > 0) {
                params.section = section;
            }

            return mw.util.getUrl(title, params);
        }


        showActionButton(verdict, comments = '') {
            const container = document.getElementById('verifier-action-container');
            if (!container) return;

            container.innerHTML = '';

            if (verdict === 'NOT SUPPORTED' || verdict === 'PARTIALLY SUPPORTED' || verdict === 'SOURCE UNAVAILABLE') {
                const btn = new OO.ui.ButtonWidget({
                    label: this.t('Edit Section'),
                    flags: ['progressive'],
                    icon: 'edit',
                    href: this.buildEditUrl(),
                    target: '_blank'
                });
                container.appendChild(btn.$element[0]);
                this.bindEditLink(btn.$element[0].querySelector('a'), this.activeRefElement);
            }

            const feedback = this.buildFeedbackControls({
                checkId: this.activeCheckId,
                citationNumber: this.activeCitationNumber,
                claimText: this.activeClaim,
                url: this.activeSourceUrl,
                verdict,
                comments,
            });
            if (feedback) container.appendChild(feedback);
        }

        // ========================================
        // FEEDBACK
        // ========================================
        //
        // Two destinations, split by what the feedback actually is. A rating
        // is a datapoint: high volume, only useful aggregated, so it goes
        // straight to the worker keyed on the check id. A comment is a
        // conversation: it needs to be public, and it needs to support
        // follow-up questions, so it goes on-wiki as a talk-page section. The
        // check id appears on both sides, which is what lets them be joined.
        //
        // The script never writes the comment itself. Clicking Comment opens
        // Wikipedia's own new-section form with the context preloaded, and the
        // editor writes and publishes there, in the interface they already
        // know — with preview, signature, and native handling of blocks,
        // CAPTCHAs and abuse filters. The cost is that the script never learns
        // whether they went through with it, so the talk section is joined to
        // the check row by the scheduled scrape rather than at click time.

        // Random per-browser token, minted once. Lets repeat clicks from one
        // browser be collapsed without recording anything about the user.
        getFeedbackClientId() {
            try {
                let id = localStorage.getItem('verifier_feedback_client_id');
                if (!id) {
                    id = newCheckId() + newCheckId();
                    localStorage.setItem('verifier_feedback_client_id', id);
                }
                return id;
            } catch (e) {
                return null;  // private mode, or storage disabled
            }
        }

        sendFeedback(fields) {
            return postFeedback(buildFeedbackPayload({
                ...fields,
                clientId: this.getFeedbackClientId(),
            }));
        }

        // Everything the feedback controls need about one displayed verdict,
        // from either a report result object or the sidebar's active state.
        feedbackContextFor(result) {
            const provider = this.providers[this.currentProvider] || {};
            const revisionId = this.getArticleRevisionId();
            return {
                checkId: result?.checkId ?? null,
                articleUrl: (typeof window !== 'undefined' && window.location)
                    ? `${window.location.origin}${window.location.pathname}`
                    : '',
                articleTitle: typeof mw !== 'undefined' ? mw.config.get('wgTitle') : document.title,
                revisionId,
                revisionUrl: this.getRevisionPermalinkUrl(revisionId),
                citationNumber: result?.citationNumber ?? '',
                claimText: result?.claimText ?? '',
                sourceUrl: result?.url ?? '',
                verdict: result?.verdict ?? '',
                comments: result?.comments ?? '',
                providerName: result?.providerName || provider.name || '',
                model: result?.model || provider.model || '',
                scriptVersion: SCRIPT_VERSION,
            };
        }

        // The Yes / No / Comment row. Returns null when the check has no id —
        // an unparseable or errored verdict has nothing to attach feedback to,
        // and offering controls that silently go nowhere would be worse than
        // offering none.
        buildFeedbackControls(result) {
            const context = this.feedbackContextFor(result);
            if (!context.checkId) return null;

            const wrap = document.createElement('div');
            wrap.className = 'verifier-feedback';

            // Two status lines, not one: a confirmation the editor never sees
            // is the same as no confirmation, so each sits immediately below
            // the control that produced it — the rating under the thumbs, the
            // correction under the chips.
            const makeStatus = () => {
                const el = document.createElement('div');
                el.className = 'verifier-feedback-status';
                el.setAttribute('role', 'status');
                return el;
            };
            const setStatusOn = (el) => (msg, isError = false) => {
                el.textContent = msg;
                el.classList.toggle('is-error', isError);
                el.classList.toggle('is-done', !isError && !!msg);
            };

            const status = makeStatus();
            const setStatus = setStatusOn(status);

            const row = document.createElement('div');
            row.className = 'verifier-feedback-row';
            const prompt = document.createElement('span');
            prompt.className = 'verifier-feedback-prompt';
            prompt.textContent = this.t('Was this right?');
            row.appendChild(prompt);

            const correction = document.createElement('div');
            correction.className = 'verifier-feedback-correction';
            correction.hidden = true;
            const correctionStatus = makeStatus();
            const setCorrectionStatus = setStatusOn(correctionStatus);
            let correctedVerdict = null;

            // Icon + label frameless buttons, exactly like Comment below. Two
            // bare emoji beside an icon-and-label button read as decoration
            // rather than as part of the same set; `check` and `close` come
            // from oojs-ui.styles.icons-interactions, which is already loaded,
            // and inherit the dark-mode icon inversion every other icon gets.
            const up = new OO.ui.ButtonWidget({
                label: this.t('Yes'),
                icon: 'check',
                title: this.t('This verdict looks right'),
                framed: false,
            });
            const down = new OO.ui.ButtonWidget({
                label: this.t('No'),
                icon: 'close',
                title: this.t('This verdict looks wrong'),
                framed: false,
            });
            up.$element.addClass('verifier-feedback-thumb');
            down.$element.addClass('verifier-feedback-thumb');
            const rate = (rating, button) => {
                up.setDisabled(true);
                down.setDisabled(true);
                button.$element.addClass('is-chosen');
                (button === up ? down : up).$element.addClass('is-dimmed');
                setStatus(this.t('Thanks — recorded.'));
                this.sendFeedback({ checkId: context.checkId, rating })
                    .catch(() => setStatus(this.t('Could not record that, sorry.'), true));
                // The corrected-verdict chips are only worth asking for when the
                // editor has said the verdict is wrong; after a thumbs-up there
                // is nothing to correct.
                correction.hidden = rating >= 0;
            };
            up.on('click', () => rate(1, up));
            down.on('click', () => rate(-1, down));
            row.appendChild(up.$element[0]);
            row.appendChild(down.$element[0]);

            // Opens Wikipedia's own new-section form with the context already
            // in the edit box. Kept as a real href rather than a window.open
            // so middle-click and open-in-new-tab behave normally; the target
            // is rebuilt if a correction is chosen, so that choice travels
            // into the comment.
            const commentBtn = new OO.ui.ButtonWidget({
                label: this.t('Comment'),
                icon: 'feedback',
                framed: false,
                href: buildCommentUrl(context),
                target: '_blank',
            });
            row.appendChild(commentBtn.$element[0]);

            // A thumbs-down plus one more click yields a labelled example —
            // the same thing the Google Form existed to collect, at a fraction
            // of the friction.
            const correctionLabel = document.createElement('span');
            correctionLabel.className = 'verifier-feedback-prompt';
            correctionLabel.textContent = this.t('What should it have been?');
            correction.appendChild(correctionLabel);
            const chips = VERDICT_LIST.map(verdict => {
                const chip = new OO.ui.ButtonWidget({ label: this.t(verdict), framed: false });
                chip.$element.addClass('verifier-feedback-chip');
                chip.on('click', () => {
                    correctedVerdict = verdict;
                    chips.forEach(c => {
                        c.setDisabled(true);
                        if (c !== chip) c.$element.addClass('is-dimmed');
                    });
                    chip.$element.addClass('is-chosen');
                    setCorrectionStatus(this.t('Thanks — recorded.'));
                    commentBtn.setHref(buildCommentUrl({ ...context, correctedVerdict }));
                    // rating is omitted here: the thumbs-down already counted,
                    // and a second row carrying it would double-count.
                    this.sendFeedback({ checkId: context.checkId, correctedVerdict: verdict })
                        .catch(() => setCorrectionStatus(this.t('Could not record that, sorry.'), true));
                });
                correction.appendChild(chip.$element[0]);
                return chip;
            });
            correction.appendChild(correctionStatus);

            wrap.appendChild(row);
            wrap.appendChild(status);
            wrap.appendChild(correction);
            return wrap;
        }


        clearResult() {
            const verdictEl = document.getElementById('verifier-verdict');
            const commentsEl = document.getElementById('verifier-comments');

            if (verdictEl) {
                verdictEl.textContent = '';
                verdictEl.className = '';
            }
            if (commentsEl) {
                commentsEl.textContent = '';
            }
            const quoteEl = document.getElementById('verifier-quote');
            if (quoteEl) quoteEl.innerHTML = '';
            const nextEl = document.getElementById('verifier-verdict-next');
            if (nextEl) nextEl.textContent = '';
            const severityEl = document.getElementById('verifier-severity');
            if (severityEl) severityEl.innerHTML = '';
            const leadNoteEl = document.getElementById('verifier-lead-note');
            if (leadNoteEl) leadNoteEl.textContent = '';
            this.activeCheckId = null;
            this.hasResult = false;
            this.renderUiState();
            const actionContainer = document.getElementById('verifier-action-container');
            if (actionContainer) {
                actionContainer.innerHTML = '';
            }
            const groupEl = document.getElementById('verifier-claim-group-indicator');
            if (groupEl) {
                groupEl.style.display = 'none';
                groupEl.innerHTML = '';
            }
        }

        renderClaimGroupIndicator(refElement) {
            const indicatorEl = document.getElementById('verifier-claim-group-indicator');
            if (!indicatorEl) return;
            const group = this.getCitationGroup(refElement);
            if (!group || group.length <= 1) {
                indicatorEl.style.display = 'none';
                indicatorEl.innerHTML = '';
                return;
            }
            const activeWrapper = refElement.closest('.reference');
            const numbers = group.map(wrapper => {
                const anchor = wrapper.querySelector('a');
                const text = anchor ? anchor.textContent.replace(/[\[\]]/g, '').trim() : '?';
                const isActive = wrapper === activeWrapper;
                const span = `<span class="${isActive ? 'group-active' : ''}">[${this.escapeHtml(text)}]</span>`;
                return span;
            }).join(' ');
            indicatorEl.innerHTML = this.t('Part of a group of {count} citations: {numbers}', { count: group.length, numbers });
            indicatorEl.style.display = '';
        }
    }
    
    if (typeof mw !== 'undefined' && [0, 2, 118].includes(mw.config.get('wgNamespaceNumber'))) {
        mw.loader.using(['mediawiki.util', 'mediawiki.api', 'oojs-ui-core', 'oojs-ui-widgets', 'oojs-ui-windows', 'oojs-ui.styles.icons-interactions']).then(function() {
            $(function() {
                // Named in the console so a bug report can say which version ran.
                console.info(`[CitationVerifier] Source Verifier ${SCRIPT_VERSION}`);
                new WikipediaSourceVerifier();
            });
        });
    }
})();
