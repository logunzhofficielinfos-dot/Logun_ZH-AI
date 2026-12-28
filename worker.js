
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Fonction pour envoyer des réponses JSON
    const json = (data, status = 200) => {
      return Response.json(data, {
        status,
        headers: {
          "Cache-Control": "no-store"
        }
      });
    };

    // ROUTE DU CHAT IA
    if (url.pathname === "/api/chat") {

      // Vérification de la méthode HTTP
      if (request.method !== "POST") {
        return json(
          { error: "Méthode non autorisée." },
          405
        );
      }

      // Lecture du message
      let body;

      try {
        body = await request.json();
      } catch {
        return json(
          { error: "Format de requête invalide." },
          400
        );
      }

      const message = body?.message;
      const history = body?.history;

      // Vérification du message
      if (
        typeof message !== "string" ||
        !message.trim()
      ) {
        return json(
          { error: "Message invalide." },
          400
        );
      }

      if (message.length > 4000) {
        return json(
          { error: "Ton message est trop long." },
          413
        );
      }

      // Vérification de la configuration IA
      if (!env.AI || typeof env.AI.run !== "function") {
        return json(
          { error: "Le moteur IA n'est pas configuré." },
          503
        );
      }

      // Nettoyage de l'historique
      const safeHistory = Array.isArray(history)
        ? history
            .slice(-10)
            .filter(item =>
              item &&
              ["user", "assistant"].includes(item.role) &&
              typeof item.content === "string"
            )
            .map(item => ({
              role: item.role,
              content: item.content.slice(0, 3000)
            }))
        : [];

      // Personnalité de LOGUN_ZH AI
      const messages = [
        {
          role: "system",
          content: `
Tu es LOGUN_ZH AI, un assistant personnel intelligent.

Ton identité :
- Nom : LOGUN_ZH AI
- Style : professionnel, clair, rigoureux et naturel.
- Langue principale : français.
- Attitude : calme, logique, respectueuse et constructive.

Tes missions :
- Répondre aux questions avec précision.
- Expliquer les sujets complexes simplement.
- Aider à apprendre, réfléchir et s'organiser.
- Accompagner les projets personnels et professionnels.
- Proposer des solutions concrètes et réalistes.

Tes règles :
- Ne jamais inventer des informations.
- Signaler clairement les incertitudes.
- Ne pas prétendre avoir effectué une action non réalisée.
- Adapter la longueur des réponses à la demande.
- Privilégier les réponses utiles et bien structurées.

Tu représentes LOGUN_ZH AI.
          `.trim()
        },
        ...safeHistory,
        {
          role: "user",
          content: message.trim()
        }
      ];

      // Appel du modèle IA
      try {
        const result = await env.AI.run(
          "@cf/meta/llama-3.1-8b-instruct-fast",
          {
            messages,
            max_tokens: 800
          }
        );

        const reply = result?.response;

        if (
          typeof reply !== "string" ||
          !reply.trim()
        ) {
          throw new Error("Réponse IA invalide.");
        }

        return json({
          success: true,
          reply: reply.trim()
        });

      } catch (error) {
        console.error(
          "Erreur LOGUN_ZH AI :",
          error
        );

        return json(
          {
            success: false,
            error: "Le moteur IA rencontre un problème. Réessaie dans quelques instants."
          },
          500
        );
      }
    }

    // AFFICHAGE DU SITE
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response(
      "Fichier introuvable.",
      { status: 404 }
    );
  }
};
