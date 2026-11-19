import express from "express";

express().listen(3001, "127.0.0.1", () => {
  console.log("EasyBooking API is listening on http://127.0.0.1:3001");
});
