import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check, Eye, Mic, Monitor, Smartphone, Star, Tablet } from "lucide-react";
import { AppHeader } from "@/components/Brand";
import { AiApiGuide } from "@/components/AiApiHelp";
import { GuidePdfButton } from "@/components/GuidePdfButton";
import askAsset from "@/assets/guide/ask-ipad-20261230.png.asset.json";
import direAsset from "@/assets/guide/dire-ipad-20261230.png.asset.json";
import fullscreenAsset from "@/assets/guide/plein-ecran-ipad-20261230.png.asset.json";
import gradiumAsset from "@/assets/guide/gradium-ipad-20261230.png.asset.json";
import elevenlabsAsset from "@/assets/guide/elevenlabs-ipad-20261230.png.asset.json";
import favoritesAsset from "@/assets/guide/favoris-ipad-20261230.png.asset.json";
import historyAsset from "@/assets/guide/historique-ipad-20261230.png.asset.json";

export const Route = createFileRoute("/guide")({
  staticData: { sitemap: true },
  component: GuidePage,
  head: () => ({
    meta: [
      { title: "Invincible Voice — Guide d'utilisation" },
      {
        name: "description",
        content:
          "Prenez en main Invincible Voice étape par étape : questions, phrases, voix, plein écran, favoris, historique et réglages personnels.",
      },
      { property: "og:title", content: "Invincible Voice — Guide d'utilisation" },
      {
        property: "og:description",
        content: "Le guide illustré d'Invincible Voice : questions, phrases, voix, plein écran, favoris et historique personnel.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

type Accent = "blue" | "orange" | "ink";

function accentClass(accent: Accent) {
  if (accent === "blue") return "text-ask";
  if (accent === "orange") return "text-say";
  return "text-ink";
}

function NumberBadge({
  number,
  small = false,
  light = false,
}: {
  number: number;
  small?: boolean;
  light?: boolean;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full border-2 font-display ${
        small ? "h-9 w-9 text-[15px]" : "h-11 w-11 text-[19px]"
      } ${light ? "border-paper bg-paper text-ink" : "border-ink bg-ink text-paper"}`}
      aria-hidden="true"
    >
      {number}
    </span>
  );
}

function DeviceBand() {
  const items = [
    { icon: Smartphone, label: "Téléphone" },
    { icon: Tablet, label: "Tablette" },
    { icon: Monitor, label: "Ordinateur" },
  ];

  return (
    <section
      className="mt-9 rounded-[24px] border-2 border-ink bg-ink px-5 py-6 text-paper sm:px-8"
      aria-label="Fonctionne sur téléphone, tablette et ordinateur"
    >
      <p className="text-center font-display text-[22px] leading-snug sm:text-[27px]">
        Fonctionne sur téléphone, tablette et ordinateur
      </p>
      <ul className="mt-5 flex flex-wrap items-center justify-center gap-3">
        {items.map(({ icon: Icon, label }) => (
          <li
            key={label}
            className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-paper px-5 font-display text-[16px] text-ink sm:text-[18px]"
          >
            <Icon className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}

function MicNotice() {
  return (
    <div className="mt-5 flex min-h-[64px] items-center gap-4 rounded-[20px] border-2 border-ask bg-ask px-5 py-4 text-card sm:px-6">
      <Mic className="h-7 w-7 shrink-0" strokeWidth={2.2} aria-hidden="true" />
      <p className="font-display text-[18px] leading-snug sm:text-[21px]">
        Touchez le micro : Invincible Voice écoute votre interlocuteur
      </p>
    </div>
  );
}

const chapterCards: Array<{
  id: string;
  number: string;
  title: string;
  description: string;
  accent: Accent;
}> = [
  {
    id: "guide-01",
    number: "01",
    title: "Demandez-moi",
    description: "Posez une question, obtenez une réponse à la première personne.",
    accent: "blue",
  },
  {
    id: "guide-02",
    number: "02",
    title: "Je veux te dire",
    description: "Préparez une phrase, puis lisez-la avec votre voix.",
    accent: "orange",
  },
  {
    id: "guide-03",
    number: "03",
    title: "Plein écran",
    description: "Affichez le texte, chez vous ou en face de vous.",
    accent: "ink",
  },
];

const chapterLinks: Array<{ id: string; number: string; label: string; accent: Accent }> = [
  { id: "guide-04", number: "04", label: "Claude, ChatGPT, Mistral, Gemini, DeepSeek et Grok", accent: "blue" },
  { id: "guide-05", number: "05", label: "Profil et documents", accent: "orange" },
  { id: "guide-06", number: "06", label: "Favoris", accent: "orange" },
  { id: "guide-07", number: "07", label: "Pocket TTS sans clé", accent: "blue" },
  { id: "guide-08", number: "08", label: "Gradium et ElevenLabs", accent: "orange" },
  { id: "guide-09", number: "09", label: "Commande oculaire", accent: "ink" },
  { id: "guide-10", number: "10", label: "Historique : 50 à 125 phrases", accent: "blue" },
];

function GuideContents() {
  return (
    <nav className="mt-10" aria-label="Sommaire du guide">
      <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-muted">Dans ce guide</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <a
          href="#guide-start"
          className="flex min-h-[158px] flex-col justify-center rounded-[20px] border-2 border-ink bg-ink p-5 text-paper transition-opacity hover:opacity-90 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ask"
        >
          <span className="font-display text-[23px]">Premier essai</span>
          <span className="mt-2 text-[16px] leading-relaxed">Commencez en trois étapes, sans clé IA.</span>
          <span className="mt-3 inline-flex items-center gap-2 text-[15px] font-semibold">
            Commencer <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </a>
        {chapterCards.map((chapter) => (
          <a
            key={chapter.id}
            href={`#${chapter.id}`}
            className="flex min-h-[158px] flex-col rounded-[20px] border-2 border-ink bg-card p-5 transition-colors hover:bg-paper focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ask"
          >
            <span className="font-display text-[20px] leading-snug">
              <span className={`mr-2 ${accentClass(chapter.accent)}`}>{chapter.number}</span>{" "}
              {chapter.title}
            </span>
            <span className="mt-2 text-[16px] leading-relaxed text-muted">{chapter.description}</span>
          </a>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <span className="mr-1 text-[16px] text-muted">Et aussi :</span>
        {chapterLinks.map((chapter) => (
          <a
            key={chapter.id}
            href={`#${chapter.id}`}
            className="inline-flex min-h-[48px] items-center rounded-full border-2 border-dashed border-ink bg-transparent px-4 py-2 text-[15px] font-medium transition-colors hover:bg-card focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ask"
          >
            <span className={`mr-2 font-display ${accentClass(chapter.accent)}`}>{chapter.number}</span>
            {chapter.label}
          </a>
        ))}
      </div>
    </nav>
  );
}

function ChapterHeading({
  id,
  number,
  title,
  description,
  accent,
}: {
  id: string;
  number: string;
  title: string;
  description: string;
  accent: Accent;
}) {
  return (
    <div className="flex items-start gap-4">
      <span className={`pt-1 font-display text-[26px] leading-none ${accentClass(accent)}`} aria-hidden="true">
        {number}
      </span>
      <div className="min-w-0">
        <h2 id={id} className="font-display text-[29px] leading-tight sm:text-[38px]">{title}</h2>
        <p className="mt-3 max-w-[800px] text-[18px] leading-relaxed text-muted">{description}</p>
      </div>
    </div>
  );
}

function IllustratedStep({
  id,
  number,
  title,
  description,
  image,
  alt,
  tips,
  accent,
  notice = false,
}: {
  id: string;
  number: string;
  title: string;
  description: string;
  image: string;
  alt: string;
  tips: string[];
  accent: Accent;
  notice?: boolean;
}) {
  return (
    <section id={id} className="mt-8 scroll-mt-6 rounded-[24px] border-2 border-ink bg-card p-5 sm:p-8" aria-labelledby={`${id}-title`}>
      <div className="flex items-start gap-4">
        <span className={`pt-1 font-display text-[26px] leading-none ${accentClass(accent)}`} aria-hidden="true">
          {number}
        </span>
        <div>
          <h2 id={`${id}-title`} className="font-display text-[29px] leading-tight sm:text-[38px]">
            {title}
          </h2>
          <p className="mt-3 max-w-[800px] text-[18px] leading-relaxed text-muted">{description}</p>
        </div>
      </div>

      {notice ? <MicNotice /> : null}

      <figure className="mt-7 grid items-start gap-7 md:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <img
          src={image}
          alt={alt}
          width={868}
          height={1228}
          className="mx-auto block h-auto w-full max-w-[400px] rounded-[18px] border-2 border-ink"
          loading="lazy"
        />
        <figcaption>
          <ol className="grid gap-5">
            {tips.map((tip, index) => (
              <li key={tip} className="flex items-start gap-3 rounded-[16px] bg-paper p-4 text-[17px] leading-relaxed">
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
    <div className="min-h-screen bg-paper text-ink">
      <AppHeader />
      <main className="mx-auto w-full max-w-[1080px] px-5 pb-20 pt-11 sm:px-8">
        <header>
          <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-muted">Guide d'utilisation V2</p>
          <h1 className="mt-3 max-w-[900px] font-display text-[42px] leading-[1.06] sm:text-[56px]">
            Prise en mains en 30 minutes chrono
          </h1>
          <p className="mt-5 max-w-[790px] text-[19px] leading-relaxed text-muted sm:text-[20px]">
            Deux modes pour communiquer : répondre à une question ou préparer une phrase à dire.
            Retrouvez aussi vos phrases préférées dans l’onglet Favoris.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-5">
            <div className="flex flex-wrap gap-3">
              <Link to="/dire" className="btn btn-primary min-h-[52px]">
                Ouvrir Invincible Voice <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <GuidePdfButton />
            </div>
            <p className="max-w-[410px] text-[15px] leading-relaxed text-muted">
              Ouvrez <strong className="text-ink">myinvinciblevoice.com</strong> dans votre navigateur et connectez-vous avec Google.
              Aucun fichier à télécharger pour utiliser le site.
            </p>
          </div>
        </header>

        <DeviceBand />
        <MicNotice />
        <GuideContents />
        <p className="mt-5 text-[14px] leading-relaxed text-muted">
          Mise à jour du 30 décembre 2026. Les sept illustrations montrent l’application sur iPad avec des exemples fictifs et des voix de démonstration.
        </p>

        <section id="guide-start" className="mt-8 scroll-mt-6 rounded-[24px] border-2 border-ink bg-ink p-5 text-paper sm:p-8" aria-labelledby="guide-start-title">
          <p className="text-[13px] font-semibold uppercase tracking-[0.18em]">Premier essai</p>
          <h2 id="guide-start-title" className="mt-2 font-display text-[30px] sm:text-[38px]">Commencez en trois étapes</h2>
          <ol className="mt-6 grid gap-4 lg:grid-cols-3">
            {[
              ["Ouvrez l’application", "Ouvrez myinvinciblevoice.com dans votre navigateur et touchez Continuer avec Google. Aucun fichier à télécharger pour utiliser le site."],
              ["Dites une première phrase", "L’application s’ouvre sur Je veux te dire, en mode Tel quel. Écrivez une phrase, touchez Générer, puis Lire ou Plein écran."],
              ["Personnalisez votre compte", "Dans Paramètres, ajoutez votre profil et choisissez Claude, ChatGPT, Mistral, Gemini (Google), DeepSeek ou Grok. Pour la voix, commencez avec Pocket TTS, sans clé. Le même compte Google retrouve vos réglages, documents et favoris sur vos autres appareils ; une voix créée sur l’appareil reste sur cet appareil."],
            ].map(([title, text], index) => (
              <li key={title} className="rounded-[18px] bg-paper p-5 text-ink">
                <NumberBadge number={index + 1} />
                <h3 className="mt-4 font-display text-[22px]">{title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-[16px] leading-relaxed">
            Une connexion Internet est nécessaire pour vous connecter et utiliser l’IA ou les voix en ligne. Tel quel ne nécessite pas de clé IA.
          </p>
        </section>

        <IllustratedStep
          id="guide-01"
          number="01"
          title="Demandez-moi : posez votre question"
          description="Écrivez ou dictez une question. Invincible Voice répond à la première personne, en utilisant la présentation et les documents enregistrés dans vos paramètres."
          notice
          image={askAsset.url}
          alt="Vue sur iPad du mode Demandez-moi avec une question, une réponse bleue et les boutons d'action."
          accent="blue"
          tips={[
            "Choisissez Français, English ou Deutsch, puis Bref ou Long. Bref est sélectionné par défaut ; Long donne une réponse plus développée. L’IA répond dans la langue choisie, y compris en allemand avec Deutsch.",
            "Écrivez la question ou touchez le micro pour la dicter. Autorisez le micro, touchez-le à nouveau pour arrêter, vérifiez la transcription puis touchez Envoyer. Votre clé IA doit être enregistrée.",
            "La réponse apparaît en bleu : modifiez-la, écoutez-la, affichez-la en plein écran ou touchez l’étoile pour la garder en favori.",
          ]}
        />

        <IllustratedStep
          id="guide-02"
          number="02"
          title="Je veux te dire : préparez une phrase"
          description="Ce mode vous aide à faire une demande ou à exprimer un besoin. Vous gardez toujours la possibilité de modifier la phrase avant de la lire."
          image={direAsset.url}
          alt="Vue sur iPad du mode Je veux te dire avec une phrase orange et les boutons Plein écran, Éditer et Lire."
          accent="orange"
          tips={[
            "Tel quel conserve exactement vos mots, sans IA et sans traduction. Améliorer formule une phrase à partir de mots-clés avec votre IA. Choisissez Français, English ou Deutsch ; en allemand, Améliorer propose une phrase en allemand.",
            "Écrivez vos mots ou votre phrase dans le champ du bas, puis touchez Générer.",
            "Vérifiez la phrase orange, modifiez-la avec Éditer, puis touchez Lire. Stop interrompt la lecture. L’étoile garde une phrase en favori ; dans Historique, Voir permet de sélectionner une ancienne phrase.",
          ]}
        />

        <IllustratedStep
          id="guide-03"
          number="03"
          title="Affichez le texte pour communiquer"
          description="Plein écran affiche le texte dans votre sens de lecture. Le bouton dont le nom est écrit à l'envers retourne le texte pour la personne assise en face de vous."
          image={fullscreenAsset.url}
          alt="Vue sur iPad du plein écran retourné avec le texte à l'envers et les commandes de taille en haut."
          accent="ink"
          tips={[
            "Agrandissez ou réduisez le texte avec A+ et A−. La flèche change son orientation ; Fermer quitte l'affichage.",
            "Le texte retourné à 180° se lit facilement depuis l'autre côté de la table.",
          ]}
        />

        <section id="guide-04" className="mt-8 scroll-mt-6 rounded-[24px] border-2 border-ink bg-card p-5 sm:p-8" aria-labelledby="guide-04-title">
          <div className="flex items-start gap-4">
            <span className="pt-1 font-display text-[26px] leading-none text-ask" aria-hidden="true">04</span>
            <div>
              <h2 id="guide-04-title" className="font-display text-[29px] leading-tight sm:text-[38px]">Connectez votre intelligence artificielle</h2>
              <p className="mt-3 max-w-[800px] text-[18px] leading-relaxed text-muted">
                Pour utiliser Demandez-moi ou Améliorer, choisissez Claude, ChatGPT, Mistral, Gemini (Google), DeepSeek ou Grok dans Paramètres → Mon IA et enregistrez votre propre clé API. Un seul service suffit ; Tel quel fonctionne sans clé IA. Chaque compte conserve ses réglages et paie sa propre utilisation selon les tarifs du service choisi.
              </p>
            </div>
          </div>
          <div className="mt-7 rounded-[18px] bg-paper p-5 sm:p-6"><AiApiGuide /></div>
          <Link to="/parametres" className="btn btn-ask mt-6 min-h-[52px]">Connecter mon IA <ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>
        </section>

        <section id="guide-05" className="mt-8 scroll-mt-6 rounded-[24px] border-2 border-ink bg-card p-5 sm:p-8" aria-labelledby="guide-05-title">
          <ChapterHeading
            id="guide-05-title"
            number="05"
            title="Personnalisez votre espace"
            description="Votre compte Google retrouve vos réglages personnels. Dans Paramètres, ajoutez votre présentation, votre voix et vos documents, puis cliquez sur Enregistrer."
            accent="orange"
          />
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {[
              ["Votre présentation", "Indiquez qui vous êtes pour obtenir des réponses à la première personne."],
              ["Votre voix", "Sans configuration de voix en ligne complète, Pocket TTS de Kyutai parle sur cet appareil. La première lecture dans une langue télécharge environ 220 Mo. Une voix personnelle créée sur l’appareil ne se retrouve pas automatiquement sur vos autres appareils. Pour Gradium ou ElevenLabs, suivez les étapes ci-dessous."],
              ["Vos documents", "Ajoutez des fichiers PDF, Word ou texte pour enrichir les réponses."],
            ].map(([title, text]) => (
              <article key={title} className="rounded-[18px] bg-paper p-5">
                <h3 className="font-display text-[22px]">{title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-muted">{text}</p>
              </article>
            ))}
          </div>
          <Link to="/parametres" className="btn btn-primary mt-6 min-h-[52px]">Ouvrir les paramètres <ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>
        </section>

        <section id="guide-06" className="mt-8 scroll-mt-6 rounded-[24px] border-2 border-ink bg-card p-5 sm:p-8" aria-labelledby="guide-06-title">
          <ChapterHeading
            id="guide-06-title"
            number="06"
            title="Gardez vos phrases en favoris"
            description="Une phrase utile au quotidien ? Gardez-la pour la retrouver sans avoir à la générer à nouveau. Les favoris regroupent vos phrases des deux modes, y compris celles saisies en mode Tel quel."
            accent="orange"
          />
          <ol className="mt-7 grid gap-4 md:grid-cols-3">
            {[
              ["Ajoutez une étoile", "Après l’affichage de la phrase dans Je veux te dire ou de la réponse dans Demandez-moi, touchez l’étoile vide. Elle devient pleine : la phrase est enregistrée."],
              ["Retrouvez vos favoris", "Ouvrez l’onglet Favoris en haut de l’écran. Vos phrases y sont regroupées : vous pouvez les lire avec votre voix ou les afficher en plein écran, normal ou retourné."],
              ["Retirez une phrase", "Touchez à nouveau l’étoile pleine, dans l’onglet Favoris ou sur la phrase d’origine. La phrase quitte les favoris, sans effacer celle affichée dans la conversation."],
            ].map(([title, text], index) => (
              <li key={title} className="rounded-[18px] bg-paper p-5">
                <NumberBadge number={index + 1} small />
                <h3 className="mt-3 font-display text-[21px]">{title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-muted">{text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-7 grid items-start gap-6 md:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
            <img
              src={favoritesAsset.url}
              alt="Vue sur iPad : une phrase favorite avec les quatre boutons de catégorie et les actions de lecture."
              width={868}
              height={1228}
              loading="lazy"
              className="h-auto w-full max-w-[360px] rounded-[18px] border-2 border-ink"
            />
            <div className="rounded-[18px] border-2 border-ink p-5">
              <Star className="h-8 w-8 fill-say text-ink" aria-hidden="true" />
              <p className="mt-4 text-[17px] leading-relaxed">
                Vos favoris sont personnels et conservés sur votre compte Google, même après avoir fermé ou rechargé la page. Sur un autre appareil, connectez-vous avec le même compte pour les retrouver.
              </p>
              <p className="mt-4 text-[17px] leading-relaxed">
                Les nouveaux favoris sont rangés dans <strong>Divers</strong>. Sous chaque phrase, touchez <strong>Urgence</strong>, <strong>Aides fréquentes</strong>, <strong>Loisirs</strong> ou <strong>Divers</strong> pour changer sa catégorie.
              </p>
              <p className="mt-4 text-[16px] leading-relaxed text-muted">
                Vous pouvez aussi sélectionner une phrase de l’historique dans Je veux te dire pour l’afficher, l’éditer, puis lui ajouter une étoile. Le favori conserve le texte au moment où vous l’ajoutez ; une modification ultérieure de la phrase d’origine ne change pas ce favori.
              </p>
            </div>
          </div>
          <Link to="/favoris" className="btn btn-primary mt-6 min-h-[52px]">Retrouver mes phrases favorites <ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>
        </section>

        <section id="guide-07" className="mt-8 scroll-mt-6 rounded-[24px] border-2 border-ask bg-card p-5 sm:p-8" aria-labelledby="guide-07-title">
          <ChapterHeading
            id="guide-07-title"
            number="07"
            title="Pocket TTS : parler sans clé"
            description="Commencez avec la voix de Kyutai proposée sur votre appareil, ou créez votre propre voix sans configurer un service en ligne."
            accent="blue"
          />
          <ol className="mt-7 grid gap-4 md:grid-cols-2">
            {[
              "Dans Paramètres → Ma voix, choisissez Pocket TTS, puis touchez Enregistrer. Aucune clé de voix n’est nécessaire. Vous pouvez utiliser la voix de Kyutai proposée pour chaque langue.",
              "Essayez Lire dans une discussion. La première lecture dans une langue télécharge environ 220 Mo : gardez une connexion Internet et laissez le téléchargement se terminer.",
              "Pour utiliser votre propre voix, touchez Créer ma voix sur cet appareil. Enregistrez 10 à 30 secondes au calme, sans autre voix, ou choisissez un ancien enregistrement.",
              "Confirmez que c’est votre voix ou que vous avez l’accord de la personne enregistrée, puis touchez Créer ma voix. Attendez la confirmation, puis essayez Lire. Refaire ma voix permet de recommencer ; Revenir à la voix de Kyutai retire la voix personnelle de cet appareil.",
            ].map((text, index) => (
              <li key={text} className="flex items-start gap-3 rounded-[18px] bg-paper p-5 text-[17px] leading-relaxed">
                <NumberBadge number={index + 1} small />
                <span>{text}</span>
              </li>
            ))}
          </ol>
          <p className="mt-5 rounded-[18px] border-2 border-ask p-5 text-[17px] leading-relaxed">
            La voix personnelle reste sur cet appareil et ne se synchronise pas avec votre compte Google. Après le téléchargement, la synthèse vocale peut fonctionner sans connexion, mais cela ne rend pas tout le site disponible hors connexion : la connexion au compte et les demandes à l’IA nécessitent Internet.
          </p>
        </section>

        <section id="guide-08" className="mt-8 scroll-mt-6 rounded-[24px] border-2 border-ink bg-card p-5 sm:p-8" aria-labelledby="guide-08-title">
          <ChapterHeading
            id="guide-08-title"
            number="08"
            title="Choisissez une voix Gradium ou ElevenLabs"
            description="Dans Paramètres → Ma voix, le choix du service reste en boutons. Les longues listes de voix tierces sont en menus déroulants pour garder une page courte."
            accent="orange"
          />
          <div className="mt-7 grid items-start gap-6 lg:grid-cols-2">
            <article className="rounded-[20px] border-2 border-ink p-5 sm:p-6" aria-labelledby="guide-gradium-title">
              <h3 id="guide-gradium-title" className="font-display text-[26px]">Kyutai (Gradium)</h3>
              <ol className="mt-5 space-y-4">
                {[
                  "Choisissez Kyutai (Gradium), collez votre clé Gradium, puis touchez Enregistrer en bas de la page.",
                  "Dans Voix du catalogue Gradium, ouvrez la liste et choisissez une voix. Vos voix personnelles restent en boutons sous Mes voix.",
                  "Vous pouvez toucher Créer ma voix, enregistrer un extrait d’au moins 10 secondes ou choisir un ancien fichier, indiquer la langue et confirmer l’accord de la personne enregistrée.",
                  "Après un choix de voix du catalogue, touchez Enregistrer, puis essayez Lire dans une discussion.",
                ].map((text, index) => (
                  <li key={text} className="flex items-start gap-3 text-[16px] leading-relaxed">
                    <NumberBadge number={index + 1} small />
                    <span>{text}</span>
                  </li>
                ))}
              </ol>
              <img
                src={gradiumAsset.url}
                alt="Vue sur iPad des paramètres Gradium : clé, boutons Mes voix et liste déroulante du catalogue."
                width={868}
                height={1228}
                loading="lazy"
                className="mx-auto mt-6 h-auto w-full max-w-[340px] rounded-[18px] border-2 border-ink"
              />
            </article>
            <article className="rounded-[20px] border-2 border-ink p-5 sm:p-6" aria-labelledby="guide-elevenlabs-title">
              <h3 id="guide-elevenlabs-title" className="font-display text-[26px]">ElevenLabs</h3>
              <ol className="mt-5 space-y-4">
                {[
                  "Choisissez ElevenLabs, collez votre clé ElevenLabs, puis touchez Enregistrer.",
                  "Ouvrez Ma voix ElevenLabs et choisissez parmi les voix disponibles avec votre compte. L’identifiant est rempli automatiquement.",
                  "Si votre voix n’apparaît pas, ajoutez-la d’abord à votre compte ElevenLabs, puis rouvrez les Paramètres pour la choisir. Touchez Enregistrer puis essayez Lire.",
                  "Si la liste ne se charge pas, vérifiez la clé et son autorisation Voices Read, puis touchez Réessayer les voix ElevenLabs.",
                ].map((text, index) => (
                  <li key={text} className="flex items-start gap-3 text-[16px] leading-relaxed">
                    <NumberBadge number={index + 1} small />
                    <span>{text}</span>
                  </li>
                ))}
              </ol>
              <img
                src={elevenlabsAsset.url}
                alt="Vue sur iPad des paramètres ElevenLabs : clé, liste déroulante des voix et identifiant automatique."
                width={868}
                height={1228}
                loading="lazy"
                className="mx-auto mt-6 h-auto w-full max-w-[340px] rounded-[18px] border-2 border-ink"
              />
            </article>
          </div>
          <p className="mt-6 text-[16px] leading-relaxed text-muted">
            Après l’enregistrement, le champ de clé se vide : la mention « enregistrée » confirme qu’une clé est conservée. Ne partagez jamais une clé par message ou capture d’écran. Les voix en ligne dépendent des permissions et limites de votre compte fournisseur.
          </p>
        </section>

        <section id="guide-09" className="mt-8 scroll-mt-6 rounded-[24px] border-2 border-ink bg-card p-5 sm:p-8" aria-labelledby="guide-09-title">
          <ChapterHeading
            id="guide-09-title"
            number="09"
            title="Boutons visibles et commande oculaire"
            description="Les choix essentiels restent directement visibles, avec de grandes zones à toucher et une coche sur le choix actif."
            accent="ink"
          />
          <div className="mt-6 grid gap-4 md:grid-cols-[auto_minmax(0,1fr)]">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ink text-paper">
              <Eye className="h-8 w-8" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[18px] leading-relaxed">
                Les langues, les modes, les services et les catégories de favoris se choisissent avec de grands boutons ; une coche signale le choix actif. Seuls les catalogues de voix tierces dans les paramètres utilisent des listes déroulantes.
              </p>
              <p className="mt-4 flex items-start gap-2 text-[17px] leading-relaxed text-muted">
                <Check className="mt-1 h-5 w-5 shrink-0 text-ask" aria-hidden="true" />
                <span>L’utilisation n’a pas été validée avec un matériel de commande oculaire réel. Si certaines actions vous bloquent avec votre commande oculaire, dites-le-moi et je modifierai l’application pour faciliter votre utilisation.</span>
              </p>
            </div>
          </div>
        </section>

        <section id="guide-10" className="mt-8 scroll-mt-6 rounded-[24px] border-2 border-ask bg-card p-5 sm:p-8" aria-labelledby="guide-10-title">
          <ChapterHeading
            id="guide-10-title"
            number="10"
            title="Retrouvez et gérez votre historique"
            description="Je veux te dire et Demandez-moi partagent les dernières phrases enregistrées sur votre compte. Vous choisissez combien en conserver."
            accent="blue"
          />
          <div className="mt-7 grid items-start gap-7 md:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
            <img
              src={historyAsset.url}
              alt="Vue sur iPad des paramètres Mon historique avec les boutons 50, 75, 100 et 125 phrases."
              width={868}
              height={1228}
              loading="lazy"
              className="mx-auto block h-auto w-full max-w-[400px] rounded-[18px] border-2 border-ink"
            />
            <ol className="grid gap-4">
              {[
                ["Retrouvez une phrase", "Dans Je veux te dire ou Demandez-moi, touchez Voir à côté d’Historique. Touchez une phrase pour la réafficher, puis modifiez-la, lisez-la ou ajoutez-lui une étoile."],
                ["Choisissez la limite", "Dans Paramètres → Mon historique, choisissez 50, 75, 100 ou 125 phrases, puis touchez Enregistrer. La valeur par défaut est 50."],
                ["Effacez si vous le souhaitez", "Effacer vide l’historique après confirmation. Si vous réduisez la limite, les phrases les plus anciennes sont supprimées. Vos favoris sont conservés dans les deux cas."],
              ].map(([title, text], index) => (
                <li key={title} className="rounded-[18px] bg-paper p-5">
                  <NumberBadge number={index + 1} small />
                  <h3 className="mt-3 font-display text-[21px]">{title}</h3>
                  <p className="mt-2 text-[16px] leading-relaxed text-muted">{text}</p>
                </li>
              ))}
            </ol>
          </div>
          <Link to="/parametres" className="btn btn-ask mt-6 min-h-[52px]">Régler mon historique <ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>
        </section>

        <section className="mt-10 rounded-[24px] border-2 border-ink bg-ink p-6 text-center text-paper sm:p-10" aria-labelledby="guide-play-title">
          <h2 id="guide-play-title" className="font-display text-[34px] sm:text-[44px]">À vous de jouer !</h2>
          <p className="mx-auto mt-3 max-w-[600px] text-[18px] leading-relaxed">
            Ouvrez Invincible Voice, choisissez un mode et commencez.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/ask" className="btn btn-ask min-h-[52px]">Essayer Demandez-moi</Link>
            <Link to="/dire" className="btn btn-say min-h-[52px]">Essayer Je veux te dire</Link>
            <Link to="/favoris" className="btn min-h-[52px] border-paper bg-paper text-ink">Ouvrir mes favoris</Link>
          </div>
        </section>
      </main>
    </div>
  );
}
