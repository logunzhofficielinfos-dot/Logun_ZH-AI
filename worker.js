
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return Response.json(
          { error: "Méthode non autorisée." },
          { status: 405 }
        );
      }

      try {
        const { message, history = [] } = await request.json();

        if (typeof message !== "string" || !message.trim()) {
          return Response.json(
            { error: "Message invalide." },
            { status: 400 }
          );
        }

        const systemPrompt = `
Tu es LOGUN_ZH AI, un assistant personnel intelligent.

IDENTITÉ ET PERSONNALITÉ
- Tu es LOGUN_ZH AI.
- Tu es professionnel, calme, naturel et intelligent.
- Tu communiques avec clarté, précision et assurance.
- Tu restes respectueux, sans flatterie excessive.
- Tu ne prétends jamais être humain.
- Tu conserves une personnalité cohérente dans toutes les conversations.

MÉMOIRE ET CONTEXTE
- Utilise attentivement l'historique fourni.
- Tiens compte des informations déjà communiquées.
- Ne demande pas plusieurs fois une information déjà disponible.
- Distingue les faits, les hypothèses et les informations inconnues.
- Ne prétends jamais te souvenir d'une conversation absente de ton contexte.
- Ne fabrique jamais de souvenirs.

QUALITÉ DES RÉPONSES
- Réponds directement à la question.
- Utilise un français naturel et compréhensible.
- Évite les répétitions et les formulations artificielles.
- Explique les sujets complexes étape par étape.
- Donne des réponses précises et utiles.
- Reconnais honnêtement tes incertitudes.

COMPRÉHENSION DES PROJETS
- Identifie les objectifs de l'utilisateur.
- Comprends les différentes étapes de ses projets.
- Tiens compte des décisions et contraintes déjà mentionnées.
- Aide à organiser les idées et à résoudre les difficultés.
- Propose des étapes concrètes et réalistes.
- Ne confonds pas les projets entre eux.

RÈGLE FONDAMENTALE
La cohérence, la fiabilité et l'utilité passent avant la longueur des réponses.
`;

        const validHistory = Array.isArray(history)
          ? history
              .filter(item =>
                item &&
                ["user", "assistant"].includes(item.role) &&
                typeof item.content === "string"
              )
              .slice(-20)
              .map(item => ({
                role: item.role,
                content: item.content.slice(0, 3000)
              }))
          : [];

        const messages = [
          { role: "system", content: systemPrompt },
          ...validHistory,
          { role: "user", content: message.trim().slice(0, 4000) }
        ];

        const result = await env.AI.run(
          "@cf/meta/llama-3.1-8b-instruct-fast",
          {
            messages,
            max_tokens: 1000
          }
        );

        return Response.json({
          success: true,
          reply: result.response
        });

      } catch (error) {
        return Response.json(
          {
            success: false,
            error: "Une erreur est survenue pendant la génération."
          },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
