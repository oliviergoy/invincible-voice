import { createFileRoute, Link } from "@tanstack/react-router";
import { AppHeader } from "@/components/Brand";
import { AiApiGuide } from "@/components/AiApiHelp";
import askAsset from "@/assets/guide/ask-ipad-20261217.png.asset.json";
import direAsset from "@/assets/guide/dire-ipad-20261217.png.asset.json";
import fullscreenAsset from "@/assets/guide/plein-ecran-ipad-20261217.png.asset.json";
import gradiumAsset from "@/assets/guide/gradium-ipad-20261217.png.asset.json";
import elevenlabsAsset from "@/assets/guide/elevenlabs-ipad-20261217.png.asset.json";
import favoritesAsset from "@/assets/guide/favoris-ipad-20261217.png.asset.json";

export const Route = createFileRoute("/guide")({
  staticData: { sitemap: true },
  component: GuidePage,
  head: () => ({
    meta: [
      { title: "Invincible Voice — Guide d'utilisation" },
      {
        name: "description",
        content:
          "Apprenez à connecter votre IA, préparer une phrase, utiliser votre voix, afficher un texte en plein écran et conserver vos phrases favorites avec Invincible Voice.",
      },
      { property: "og:title", content: "Invincible Voice — Guide d'utilisation" },
      {
        property: "og:description",
        content: "Le guide d'Invincible Voice : questions, phrases, voix, plein écran et favoris personnels.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type Marker = { number: number; x: string; y: string };

function PhoneIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" strokeLinecap="round" />
    </svg>
  );
}

function TabletIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="2.5" width="16" height="19" rx="2.5" />
      <path d="M10.5 18.5h3" strokeLinecap="round" />
    </svg>
  );
}

function ComputerIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="4" width="19" height="13" rx="2" />
      <path d="M7 20.5h10" strokeLinecap="round" />
    </svg>
  );
}

function DeviceBand() {
  const items = [
    { icon: <PhoneIcon />, label: "Téléphone" },
    { icon: <TabletIcon />, label: "Tablette" },
    { icon: <ComputerIcon />, label: "Ordinateur" },
  ];
  return (
    <section
      className="mt-8 rounded-[24px] border-[3px] px-5 py-5 sm:px-7"
      style={{ background: "var(--ink)", borderColor: "var(--ink)" }}
      aria-label="Fonctionne sur téléphone, tablette et ordinateur"
    >
      <p className="font-display text-center text-[22px] leading-snug sm:text-[28px]" style={{ color: "var(--paper)" }}>
        Fonctionne sur téléphone, tablette et ordinateur
      </p>
      <ul className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
        {items.map((item) => (
          <li
            key={item.label}
            className="font-display inline-flex min-h-[46px] items-center gap-2.5 rounded-full px-5 text-[16px] sm:text-[18px]"
            style={{ background: "var(--paper)", color: "var(--ink)" }}
          >
            {item.icon}
            {item.label}
          </li>
        ))}
      </ul>
    </section>
  );
}

function NumberBadge({ number, small = false }: { number: number; small?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 font-display ${
        small ? "h-8 w-8 text-[15px]" : "h-9 w-9 text-[17px] sm:h-11 sm:w-11 sm:text-[20px]"
      }`}
      style={{ background: "var(--ink)", color: "var(--paper)", borderColor: "var(--paper)" }}
      aria-hidden="true"
    >
      {number}
    </span>
  );
}

function MicIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="2.5" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3.5" />
    </svg>
  );
}

function MicNotice({ text }: { text: string }) {
  return (
    <div
      className="mt-6 flex items-center gap-4 rounded-[24px] border-[3px] px-5 py-4 sm:px-6"
      style={{ background: "var(--ask)", borderColor: "var(--ask)", color: "var(--white)" }}
    >
      <span className="shrink-0"><MicIcon /></span>
      <p className="font-display text-[19px] leading-snug sm:text-[22px]">{text}</p>
    </div>
  );
}

function IllustratedStep({
  number,
  title,
  description,
  image,
  alt,
  markers,
  tips,
  accent,
  notice,
}: {
  number: string;
  title: string;
  description: string;
  image: string;
  alt: string;
  markers: Marker[];
  tips: string[];
  accent: string;
  notice?: string;
}) {
  return (
    <section className="mt-16" aria-labelledby={`guide-step-${number}`}>
      <div className="flex items-start gap-4">
        <span className="font-display pt-1 text-[28px] leading-none" style={{ color: accent }}>
          {number}
        </span>
        <div>
          <h2 id={`guide-step-${number}`} className="font-display text-[30px] leading-tight sm:text-[40px]">
            {title}
          </h2>
          <p className="mt-3 max-w-[780px] text-[18px] leading-relaxed" style={{ color: "var(--muted)" }}>
            {description}
          </p>
        </div>
      </div>

      {notice ? <MicNotice text={notice} /> : null}

      <figure className="mt-7 grid items-start gap-7 md:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
        <div className="relative mx-auto w-full max-w-[440px] overflow-hidden rounded-[24px]" style={{ background: "var(--white)" }}>
          <img src={image} alt={alt} width={868} height={1228} className="block h-auto w-full" loading="lazy" />
          {markers.map((marker) => (
            <span
              key={marker.number}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: marker.x, top: marker.y }}
            >
              <NumberBadge number={marker.number} />
            </span>
          ))}
        </div>
        <figcaption>
          <ol className="grid gap-6">
            {tips.map((tip, index) => (
              <li key={tip} className="flex items-start gap-3 text-[17px] leading-relaxed">
                <NumberBadge number={index + 1} small />
                <span>{tip}</span>
              </li>
            ))}
          </ol>
        </figcaption>
      </figure>
    </section>
  );
}

function GuidePage() {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="mx-auto w-full max-w-[1080px] px-5 pb-16 pt-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-[760px]">
            <p className="text-[14px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--say)" }}>
              Guide d'utilisation
            </p>
            <h1 className="font-display mt-3 text-[44px] leading-[1.05] sm:text-[64px]">
              Comment utiliser Invincible Voice
            </h1>
            <p className="mt-5 text-[20px] leading-relaxed" style={{ color: "var(--muted)" }}>
              Deux modes pour communiquer : répondre à une question ou préparer une phrase à dire.
              Retrouvez aussi vos phrases préférées dans l’onglet Favoris. Ce guide V2 vous accompagne du premier essai aux réglages de votre voix.
            </p>
          </div>
          <a href="/guide-invincible-voice.pdf?v=20261217-guide-complet" download="guide-invincible-voice.pdf" className="btn btn-secondary">
            Télécharger le PDF
          </a>
        </div>

        <DeviceBand />
        <MicNotice text="Touchez le micro : Invincible Voice écoute votre interlocuteur" />
        <p className="mt-4 text-[15px]" style={{ color: "var(--muted)" }}>Mise à jour du 17 décembre 2026. Les illustrations montrent l’application sur iPad avec des exemples fictifs.</p>

        <section className="mt-8 rounded-[24px] border-[3px] p-6 sm:p-8" aria-labelledby="guide-start">
          <h2 id="guide-start" className="font-display text-[30px]">Commencez en trois étapes</h2>
          <ol className="mt-5 list-decimal space-y-4 pl-6 text-[18px] leading-relaxed">
            <li>Ouvrez <strong>myinvinciblevoice.com</strong> dans votre navigateur et touchez <strong>Continuer avec Google</strong>. Aucun fichier à télécharger pour utiliser le site.</li>
            <li>L’application s’ouvre sur <strong>Je veux te dire</strong>, en mode <strong>Tel quel</strong>. Écrivez une phrase, touchez Générer, puis Lire ou Plein écran.</li>
            <li>Dans <strong>Paramètres</strong>, personnalisez votre profil et choisissez votre IA : <strong>Claude, ChatGPT, Mistral, Gemini (Google) ou DeepSeek</strong>. Pour la voix, vous pouvez commencer avec <strong>Pocket TTS, sans clé</strong>. Le même compte Google retrouve vos réglages, documents et favoris sur vos autres appareils ; une voix créée sur l’appareil reste sur cet appareil.</li>
          </ol>
          <p className="mt-4 text-[17px]" style={{ color: "var(--muted)" }}>Une connexion Internet est nécessaire pour vous connecter et utiliser l’IA ou les voix en ligne. Tel quel ne nécessite pas de clé IA.</p>
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/ask" className="btn btn-ask">Essayer Demandez-moi</Link>
          <Link to="/dire" className="btn btn-say">Essayer Je veux te dire</Link>
          <Link to="/favoris" className="btn btn-secondary">Ouvrir mes favoris</Link>
        </div>

        <IllustratedStep
          number="01"
          title="Demandez-moi : posez votre question"
          description="Écrivez ou dictez une question. Invincible Voice répond à la première personne, en utilisant la présentation et les documents enregistrés dans vos paramètres."
          notice="Touchez le micro : Invincible Voice écoute votre interlocuteur"
          image={askAsset.url}
          alt="Vue sur iPad du mode Demandez-moi avec une question, une réponse bleue et les boutons d'action."
          accent="var(--ask)"
          markers={[]}
          tips={[
            "Choisissez Français, English ou Deutsch, puis Bref ou Long. L’IA répond dans la langue choisie ; Deutsch permet une réponse en allemand même à une question écrite en français.",
            "Écrivez la question ou touchez le micro pour la dicter. Autorisez le micro, touchez-le à nouveau pour arrêter, vérifiez la transcription puis touchez Envoyer. Votre clé IA doit être enregistrée.",
            "La réponse apparaît en bleu : modifiez-la, écoutez-la, affichez-la en plein écran ou touchez l’étoile pour la garder en favori.",
          ]}
        />

        <IllustratedStep
          number="02"
          title="Je veux te dire : préparez une phrase"
          description="Ce mode vous aide à faire une demande ou à exprimer un besoin. Vous gardez toujours la possibilité de modifier la phrase avant de la lire."
          image={direAsset.url}
          alt="Vue sur iPad du mode Je veux te dire avec une phrase orange et les boutons Plein écran, Éditer et Lire."
          accent="var(--say)"
          markers={[]}
          tips={[
            "Tel quel conserve exactement vos mots, sans IA et sans traduction. Améliorer formule une phrase à partir de mots-clés avec votre IA. Choisissez Français, English ou Deutsch ; en allemand, Améliorer propose une phrase en allemand.",
            "Écrivez vos mots ou votre phrase dans le champ du bas, puis touchez Générer.",
            "Vérifiez la phrase orange, modifiez-la avec Éditer, puis touchez Lire. Stop interrompt la lecture. L’étoile garde une phrase en favori ; sélectionnez une ancienne phrase pour la réafficher.",
          ]}
        />

        <IllustratedStep
          number="03"
          title="Affichez le texte pour communiquer"
          description="Plein écran affiche le texte dans votre sens de lecture. Le bouton dont le nom est écrit à l'envers retourne le texte pour la personne assise en face de vous."
          image={fullscreenAsset.url}
          alt="Vue sur iPad du plein écran retourné avec le texte à l'envers et les commandes de taille en haut."
          accent="var(--ink)"
          markers={[]}
          tips={[
            "Agrandissez ou réduisez le texte avec A+ et A−. La flèche change son orientation ; Fermer quitte l'affichage.",
            "Le texte retourné à 180° se lit facilement depuis l'autre côté de la table.",
          ]}
        />

        <section className="mt-16 rounded-[28px] border-[3px] p-6 sm:p-8" aria-labelledby="guide-ai">
          <div className="flex items-start gap-4">
            <span className="font-display pt-1 text-[28px] leading-none" style={{ color: "var(--ask)" }}>04</span>
            <div>
              <h2 id="guide-ai" className="font-display text-[30px] leading-tight sm:text-[40px]">
                Connectez votre intelligence artificielle
              </h2>
              <p className="mt-3 max-w-[760px] text-[18px] leading-relaxed" style={{ color: "var(--muted)" }}>
                Pour utiliser Demandez-moi ou Améliorer, choisissez Claude, ChatGPT, Mistral, Gemini (Google) ou DeepSeek dans Paramètres → Mon IA et enregistrez votre propre clé API. Un seul service suffit ; Tel quel fonctionne sans clé IA.
                Chaque compte conserve ses réglages et paie sa propre utilisation selon les tarifs du service choisi.
              </p>
            </div>
          </div>
          <div className="mt-6"><AiApiGuide /></div>
          <Link to="/parametres" className="btn btn-primary mt-6">Connecter mon IA</Link>
        </section>

        <section className="mt-16 rounded-[28px] border-[3px] p-6 sm:p-8" aria-labelledby="guide-settings">
          <p className="font-display text-[28px]" style={{ color: "var(--say)" }}>05</p>
          <h2 id="guide-settings" className="font-display mt-2 text-[30px] sm:text-[40px]">
            Personnalisez votre espace
          </h2>
          <p className="mt-3 max-w-[760px] text-[18px] leading-relaxed" style={{ color: "var(--muted)" }}>
            Votre compte Google retrouve vos réglages personnels. Dans Paramètres, ajoutez votre présentation,
            votre voix et vos documents, puis cliquez sur Enregistrer.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              ["Votre présentation", "Indiquez qui vous êtes pour obtenir des réponses à la première personne."],
              ["Votre voix", "Sans configuration de voix en ligne complète, Pocket TTS de Kyutai parle sur cet appareil. La première lecture dans une langue télécharge environ 220 Mo. Une voix personnelle créée sur l’appareil ne se retrouve pas automatiquement sur vos autres appareils. Pour Gradium ou ElevenLabs, suivez les étapes ci-dessous."],
              ["Vos documents", "Ajoutez des fichiers PDF, Word ou texte pour enrichir les réponses."],
            ].map(([title, text]) => (
              <div key={title} className="rounded-2xl p-5" style={{ background: "var(--white)" }}>
                <h3 className="font-display text-[21px]">{title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed" style={{ color: "var(--muted)" }}>{text}</p>
              </div>
            ))}
          </div>
          <Link to="/parametres" className="btn btn-primary mt-6">Ouvrir les paramètres</Link>
        </section>

        <section className="mt-16 rounded-[28px] border-[3px] p-6 sm:p-8" aria-labelledby="guide-favorites">
          <p className="font-display text-[28px]" style={{ color: "var(--say)" }}>06</p>
          <h2 id="guide-favorites" className="font-display mt-2 text-[30px] sm:text-[40px]">
            Gardez vos phrases en favoris
          </h2>
          <p className="mt-3 max-w-[760px] text-[18px] leading-relaxed" style={{ color: "var(--muted)" }}>
            Une phrase utile au quotidien ? Gardez-la pour la retrouver sans avoir à la générer à nouveau.
            Les favoris regroupent vos phrases des deux modes, y compris celles saisies en mode Tel quel.
          </p>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {[
              ["Ajoutez une étoile", "Après l’affichage de la phrase dans Je veux te dire ou de la réponse dans Demandez-moi, touchez l’étoile vide. Elle devient pleine : la phrase est enregistrée."],
              ["Retrouvez vos favoris", "Ouvrez l’onglet Favoris en haut de l’écran. Vos phrases y sont regroupées : vous pouvez les lire avec votre voix ou les afficher en plein écran, normal ou retourné."],
              ["Retirez une phrase", "Touchez à nouveau l’étoile pleine, dans l’onglet Favoris ou sur la phrase d’origine. La phrase quitte les favoris, sans effacer celle affichée dans la conversation."],
            ].map(([title, text], index) => (
              <li key={title} className="rounded-2xl p-5" style={{ background: "var(--white)" }}>
                <NumberBadge number={index + 1} small />
                <h3 className="font-display mt-3 text-[21px]">{title}</h3>
                <p className="mt-2 text-[17px] leading-relaxed" style={{ color: "var(--muted)" }}>{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-[18px] leading-relaxed">
            Vos favoris sont personnels et conservés sur votre compte Google, même après avoir fermé ou rechargé la page.
            Sur un autre appareil, connectez-vous avec le même compte pour les retrouver.
          </p>
          <p className="mt-4 text-[18px] leading-relaxed">Les nouveaux favoris sont rangés dans <strong>Divers</strong>. Sous chaque phrase, touchez <strong>Urgence</strong>, <strong>Aides fréquentes</strong>, <strong>Loisirs</strong> ou <strong>Divers</strong> pour changer sa catégorie.</p>
          <img src={favoritesAsset.url} alt="Vue sur iPad : une phrase favorite avec les quatre boutons de catégorie et les actions de lecture." width={868} height={1228} loading="lazy" className="mt-6 h-auto w-full max-w-[440px] rounded-2xl" />
          <p className="mt-3 text-[17px] leading-relaxed" style={{ color: "var(--muted)" }}>
            Vous pouvez aussi sélectionner une phrase de l’historique dans Je veux te dire pour l’afficher, l’éditer, puis lui ajouter une étoile.
            Le favori conserve le texte au moment où vous l’ajoutez ; une modification ultérieure de la phrase d’origine ne change pas ce favori.
          </p>
          <Link to="/favoris" className="btn btn-primary mt-6">Retrouver mes phrases favorites</Link>
        </section>

        <section className="mt-16" aria-labelledby="guide-voices">
          <p className="font-display text-[28px]" style={{ color: "var(--say)" }}>07</p>
          <h2 id="guide-voices" className="font-display mt-2 text-[30px] sm:text-[40px]">Choisissez votre voix</h2>
          <p className="mt-3 text-[18px] leading-relaxed" style={{ color: "var(--muted)" }}>Dans Paramètres → Ma voix, le choix du service reste en boutons. Les longues listes de voix tierces sont en menus déroulants pour garder une page courte.</p>
          <article className="mt-7 rounded-[24px] border-[3px] p-5 sm:p-7" aria-labelledby="guide-pocket">
            <h3 id="guide-pocket" className="font-display text-[26px]">Pocket TTS : parler sans clé</h3>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-[17px] leading-relaxed">
              <li>Dans Paramètres → Ma voix, choisissez Pocket TTS, puis touchez Enregistrer. Aucune clé de voix n’est nécessaire. Vous pouvez utiliser la voix de Kyutai proposée pour chaque langue.</li>
              <li>Essayez Lire dans une discussion. La première lecture dans une langue télécharge environ 220 Mo : gardez une connexion Internet et laissez le téléchargement se terminer.</li>
              <li>Pour utiliser votre propre voix, touchez Créer ma voix sur cet appareil. Enregistrez 10 à 30 secondes au calme, sans autre voix, ou choisissez un ancien enregistrement.</li>
              <li>Confirmez que c’est votre voix ou que vous avez l’accord de la personne enregistrée, puis touchez Créer ma voix. Attendez la confirmation, puis essayez Lire. Refaire ma voix permet de recommencer ; Revenir à la voix de Kyutai retire la voix personnelle de cet appareil.</li>
            </ol>
            <p className="mt-4 text-[17px] leading-relaxed" style={{ color: "var(--muted)" }}>La voix personnelle reste sur cet appareil et ne se synchronise pas avec votre compte Google. Après le téléchargement, la synthèse vocale peut fonctionner sans connexion, mais cela ne rend pas tout le site disponible hors connexion : la connexion au compte et les demandes à l’IA nécessitent Internet.</p>
          </article>
          <div className="mt-7 grid gap-8 md:grid-cols-2">
            <article className="rounded-[24px] border-[3px] p-5 sm:p-7">
              <h3 className="font-display text-[26px]">Kyutai (Gradium)</h3>
              <ol className="mt-4 list-decimal space-y-3 pl-5 text-[17px] leading-relaxed">
                <li>Choisissez Kyutai (Gradium), collez votre clé Gradium, puis touchez Enregistrer en bas de la page.</li>
                <li>Dans Voix du catalogue Gradium, ouvrez la liste et choisissez une voix. Vos voix personnelles restent en boutons sous Mes voix.</li>
                <li>Vous pouvez toucher Créer ma voix, enregistrer un extrait d’au moins 10 secondes ou choisir un ancien fichier, indiquer la langue et confirmer l’accord de la personne enregistrée.</li>
                <li>Après un choix de voix du catalogue, touchez Enregistrer, puis essayez Lire dans une discussion.</li>
              </ol>
              <img src={gradiumAsset.url} alt="Vue sur iPad des paramètres Gradium : clé, boutons Mes voix et liste déroulante du catalogue." width={868} height={1228} loading="lazy" className="mx-auto mt-6 h-auto w-full max-w-[440px]" />
            </article>
            <article className="rounded-[24px] border-[3px] p-5 sm:p-7">
              <h3 className="font-display text-[26px]">ElevenLabs</h3>
              <ol className="mt-4 list-decimal space-y-3 pl-5 text-[17px] leading-relaxed">
                <li>Choisissez ElevenLabs, collez votre clé ElevenLabs, puis touchez Enregistrer.</li>
                <li>Ouvrez Ma voix ElevenLabs et choisissez parmi les voix disponibles avec votre compte. L’identifiant est rempli automatiquement.</li>
                <li>Si votre voix n’apparaît pas, vous pouvez coller son identifiant dans Identifiant de ma voix. Touchez Enregistrer puis essayez Lire.</li>
                <li>Si la liste ne se charge pas, vérifiez la clé et son autorisation Voices Read, puis touchez Réessayer les voix ElevenLabs.</li>
              </ol>
              <img src={elevenlabsAsset.url} alt="Vue sur iPad des paramètres ElevenLabs : clé, liste déroulante des voix et identifiant automatique." width={868} height={1228} loading="lazy" className="mx-auto mt-6 h-auto w-full max-w-[440px]" />
            </article>
          </div>
          <p className="mt-5 text-[17px] leading-relaxed" style={{ color: "var(--muted)" }}>Après l’enregistrement, le champ de clé se vide : la mention « enregistrée » confirme qu’une clé est conservée. Ne partagez jamais une clé par message ou capture d’écran. Les voix en ligne dépendent des permissions et limites de votre compte fournisseur.</p>
        </section>

        <section className="mt-16 rounded-[24px] border-[3px] p-6 sm:p-8" aria-labelledby="guide-access">
          <h2 id="guide-access" className="font-display text-[30px]">Boutons visibles et commande oculaire</h2>
          <p className="mt-4 text-[18px] leading-relaxed">Les langues, les modes, les services et les catégories de favoris se choisissent avec de grands boutons ; une coche signale le choix actif. Seuls les catalogues de voix tierces dans les paramètres utilisent des listes déroulantes.</p>
          <p className="mt-3 text-[17px] leading-relaxed" style={{ color: "var(--muted)" }}>L’utilisation n’a pas été validée avec un matériel de commande oculaire réel. Si certaines actions vous bloquent avec votre commande oculaire, dites-le-moi et je modifierai l’application pour faciliter votre utilisation.</p>
        </section>
      </main>
    </div>
  );
}
