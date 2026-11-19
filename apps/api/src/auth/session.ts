import type { RequestHandler } from "express";

export const requireSession: RequestHandler = (request, response, next) => {
  response.set("Cache-Control", "no-store");

  const { userId } = request.session;
  if (userId === undefined) {
    response
      .status(401)
      .json({ message: "Connectez-vous pour accéder à EasyBooking." });
    return;
  }

  response.locals.userId = userId;
  next();
};
