export function fieldErrors(name: string, email: string, message: string) {
  const nameRegex = /^[\p{L}]+(?:[ '-][\p{L}]+)*$/u;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const messageRegex = /^(?=.*\S)[\s\S]{10,1000}$/;

  return {
    fullName: nameRegex.test(name.trim())
      ? ""
      : "Enter your name using letters, spaces, hyphens or apostrophes.",
    email: emailRegex.test(email.trim()) ? "" : "Enter a valid email address.",
    message: messageRegex.test(message.trim())
      ? ""
      : "Write a message of 10 to 1,000 characters.",
  };
}
export function validationForm(name: string, email: string, message: string) {
  return !Object.values(fieldErrors(name, email, message)).some(Boolean);
}
