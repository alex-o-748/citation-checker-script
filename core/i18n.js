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

export const FR_MESSAGES = {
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
export const ES_MESSAGES = {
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
export const RU_MESSAGES = {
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
export const HE_MESSAGES = {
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

export const NL_MESSAGES = {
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
export const PL_MESSAGES = {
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
export const FA_MESSAGES = {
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
export const IT_MESSAGES = {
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
export const MESSAGES = {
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
export const RTL_LANGS = new Set(['he', 'fa']);

// How each localized language is named to the LLM when asking it to write
// its free-text "comments" in that language. Keys must match MESSAGES.
export const PROMPT_LANGUAGES = {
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
export function detectUiLang() {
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
export function detectArticleLangCode() {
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
export function detectDockSide() {
    try {
        if (typeof document !== 'undefined' && document.documentElement
            && String(document.documentElement.dir).toLowerCase() === 'rtl') return 'left';
    } catch (e) { /* no DOM: default side */ }
    return 'right';
}
