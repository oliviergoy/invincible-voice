export type AiProvider = "anthropic" | "openai" | "mistral" | "gemini" | "deepseek" | "grok";

export const AI_PROVIDER_OPTIONS: Array<{ value: AiProvider; label: string }> = [
  { value: "anthropic", label: "Claude (Anthropic)" },
  { value: "openai", label: "ChatGPT (OpenAI)" },
  { value: "mistral", label: "Le Chat (Mistral)" },
  { value: "gemini", label: "Gemini (Google)" },
  { value: "deepseek", label: "DeepSeek" },
  { value: "grok", label: "Grok (xAI)" },
];

export function isAiProvider(value: string): value is AiProvider {
  return AI_PROVIDER_OPTIONS.some((option) => option.value === value);
}

const PROVIDERS: Record<AiProvider, { name: string; url: string; site: string; billing: string }> = {
  anthropic: {
    name: "Claude (Anthropic)",
    url: "https://console.anthropic.com/",
    site: "console.anthropic.com",
    billing: "Dans Billing (facturation), vérifiez vos crédits API et ajoutez-en si nécessaire. L’API est facturée séparément de l’application Claude. Si votre abonnement inclut des crédits API, vérifiez leur activation et leur solde dans la Console.",
  },
  openai: {
    name: "ChatGPT (OpenAI)",
    url: "https://platform.openai.com/",
    site: "platform.openai.com",
    billing: "Dans Billing (facturation), vérifiez le solde de votre compte API et ajoutez du crédit si nécessaire. ChatGPT et l’API ont une facturation séparée : un abonnement ChatGPT Plus ne suffit pas. Si votre offre donne droit à des crédits API, vérifiez leur activation et leur solde sur cette plateforme.",
  },
  mistral: {
    name: "Le Chat (Mistral)",
    url: "https://console.mistral.ai/",
    site: "console.mistral.ai",
    billing: "Mistral ne propose plus d’accès gratuit pour l’API : la formule « Gratuit » ne permet pas de générer des réponses. Dans Facturation, ajoutez une carte bancaire puis du crédit (quelques euros suffisent). Dans Abonnement, activez ensuite « API Pay-As-You-Go » et attendez deux à trois minutes. Un abonnement Le Chat ne remplace pas l’accès API.",
  },
  gemini: {
    name: "Gemini (Google)",
    url: "https://aistudio.google.com/api-keys",
    site: "aistudio.google.com",
    billing: "Dans Google AI Studio, vérifiez le projet associé à votre clé, vos limites d’utilisation et votre facturation. Une offre gratuite existe pour certains modèles dans certaines limites. Une nouvelle clé peut mettre environ une minute à devenir active. L’utilisation de Gemini sur le web ne remplace pas l’accès API.",
  },
  deepseek: {
    name: "DeepSeek",
    url: "https://platform.deepseek.com/api_keys",
    site: "platform.deepseek.com",
    billing: "Dans la console DeepSeek, consultez Balance (solde), Pricing (tarifs) et votre consommation. Ajoutez du crédit API si nécessaire. L’utilisation de DeepSeek sur le web ou dans son application ne remplace pas le crédit API.",
  },
  grok: {
    name: "Grok (xAI)",
    url: "https://console.x.ai/",
    site: "console.x.ai",
    billing: "Dans Billing (facturation), ajoutez du crédit API et vérifiez votre solde et vos limites. L’utilisation de Grok sur le web ou dans son application ne remplace pas le crédit API.",
  },
};

export function AiApiOverview() {
  return (
    <div className="space-y-4 text-[17px] leading-relaxed">
      <p><strong>À quoi sert l’API ?</strong> C’est le lien qui permet à Invincible Voice de demander à Claude, ChatGPT, Mistral, Gemini, DeepSeek ou Grok de rédiger un texte pour vous, sans ouvrir leur application. Un seul de ces services suffit.</p>
      <ul className="list-disc space-y-2 pl-5">
        <li><strong>« Demandez-moi » et « Améliorer » utilisent votre IA.</strong> Votre question ou vos mots, ainsi que la présentation et les documents utiles à la réponse, sont transmis au service choisi.</li>
        <li><strong>« Tel quel » n’utilise pas l’IA.</strong> Il conserve vos mots. Le bouton « Lire » utilise Pocket TTS sur l’appareil, sans clé, ou votre voix Kyutai (Gradium) ou ElevenLabs si vous l’avez configurée avec sa propre clé.</li>
      </ul>
      <p><strong>Qu’est-ce qu’une clé API ?</strong> C’est un code secret créé sur le site du fournisseur. Il autorise l’application à utiliser votre compte API. Ce n’est ni votre mot de passe, ni votre adresse e-mail. Gardez-le privé et ne l’envoyez pas dans un message ou une capture d’écran.</p>
      <p><strong>Qui paie ?</strong> L’utilisation de l’IA dépend de votre compte API, pas simplement de votre abonnement à l’application de discussion. Les frais éventuels sont facturés par le fournisseur selon la quantité de texte envoyée et reçue, y compris les documents. Consultez ses tarifs, son solde et ses limites avant de commencer.</p>
    </div>
  );
}

export function AiProviderSetup({ provider }: { provider: AiProvider }) {
  const info = PROVIDERS[provider];
  return (
    <div className="space-y-3 text-[17px] leading-relaxed">
      <h3 className="font-display text-[23px]">Connecter {info.name}</h3>
      <ol className="list-decimal space-y-3 pl-6">
        <li>Créez un compte ou connectez-vous sur <a href={info.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-ask underline underline-offset-4">{info.site}</a>. C’est la plateforme API, pas l’application de discussion.</li>
        <li>{info.billing} Consultez aussi Usage (consommation) et Limits (limites), si disponibles, pour suivre vos dépenses.</li>
        <li>Dans API Keys (clés API), créez une nouvelle clé et copiez-la immédiatement. Elle peut ne plus être visible ensuite.</li>
        <li>Dans Invincible Voice, choisissez <strong>{info.name}</strong> dans « Service », collez cette clé dans « Ma clé », puis touchez <strong>« Enregistrer » en bas de la page</strong>.</li>
      </ol>
      <p className="text-muted">Si vous changez de service, collez aussi une nouvelle clé créée chez ce fournisseur : une clé d’un service ne fonctionne pas avec les cinq autres.</p>
    </div>
  );
}

export function AiApiTroubleshooting() {
  return (
    <div className="space-y-3 text-[17px] leading-relaxed">
      <h3 className="font-display text-[23px]">Si aucune réponse n’apparaît</h3>
      <ul className="list-disc space-y-2 pl-5">
        <li><strong>Clé absente ou refusée :</strong> vérifiez que la clé correspond au service choisi, remplacez-la si nécessaire, puis touchez « Enregistrer ».</li>
        <li><strong>Clé valide, mais pas d’offre API active :</strong> la clé existe, mais le compte ne peut pas encore générer de réponses. Chez Mistral, la formule « Gratuit » ne suffit pas : sur admin.mistral.ai, ajoutez une carte et du crédit dans Facturation, activez « API Pay-As-You-Go » dans Abonnement, attendez deux à trois minutes, puis réessayez.</li>
        <li><strong>Crédit épuisé ou limite atteinte :</strong> vérifiez la facturation et la consommation sur la plateforme API. Une clé peut être valide, mais ne plus permettre de générer une réponse.</li>
        <li><strong>« Tel quel » se lit, mais « Améliorer » ou « Demandez-moi » échoue :</strong> vérifiez d’abord votre compte IA, pas votre voix.</li>
        <li><strong>Sur un autre appareil :</strong> connectez-vous avec le même compte Google pour retrouver vos réglages, puis essayez une question courte, par exemple « Comment vas-tu ? ».</li>
      </ul>
    </div>
  );
}

export function AiApiGuide() {
  return (
    <div className="space-y-8">
      <AiApiOverview />
      <AiProviderSetup provider="mistral" />
      <AiProviderSetup provider="openai" />
      <AiProviderSetup provider="anthropic" />
      <AiProviderSetup provider="gemini" />
      <AiProviderSetup provider="deepseek" />
      <AiProviderSetup provider="grok" />
      <AiApiTroubleshooting />
    </div>
  );
}