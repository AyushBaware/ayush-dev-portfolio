import toast from "react-hot-toast";

export const CONTACT_EMAIL = "ayush.baware.dev@gmail.com";

export function copyEmailWithToast() {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    toast.success(`Email: ${CONTACT_EMAIL}`);
    return;
  }
  navigator.clipboard
    .writeText(CONTACT_EMAIL)
    .then(() => {
      toast.success("Email copied");
    })
    .catch(() => {
      toast.error("Could not copy email. Please copy it manually.");
    });
}
