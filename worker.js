
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        const { message, history = [] } = await request.json();

        if (!message || typeof message !== "string") {
          return Response.json(
            { error: "Message invalide." },
            { status: 400 }
          );
        }

        const messages = [
          {
            role: "system",
            content: "Tu es LOGUN_ZH AI, un assistant utile, clair et rigoureux."
          },
          ...history.slice(-10),
          { role: "user", content: message }
        ];

        const result = await env.AI.run(
          "@cf/meta/llama-3.1-8b-instruct",
          { messages }
        );

        return Response.json({
          reply: result.response
        });

      } catch (error) {
        return Response.json(
          { error: "Le moteur IA rencontre un problème." },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
