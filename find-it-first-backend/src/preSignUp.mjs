// Cognito pre sign-up trigger: only university email addresses may register.
export const handler = async (event) => {
  const domains = (process.env.ALLOWED_DOMAINS ?? "")
    .toLowerCase().split(",").map((d) => d.trim()).filter(Boolean);
  const email = (event.request.userAttributes.email ?? "").toLowerCase();
  if (!domains.some((d) => email.endsWith("@" + d))) {
    throw new Error("Please sign up with your university email address.");
  }
  return event;
};
