export function initAccountAvatar(image, fallback) {
  image.addEventListener("error", () => {
    console.warn("Could not load Google profile photo.");
    image.hidden = true;
    fallback.removeAttribute("hidden");
  });

  return (user) => {
    const googleProfile = user?.providerData.find((provider) => provider.providerId === "google.com");
    const photoURL = user?.photoURL || googleProfile?.photoURL;
    image.hidden = !photoURL;
    fallback.toggleAttribute("hidden", Boolean(photoURL));
    if (photoURL) {
      image.src = photoURL;
    } else {
      image.removeAttribute("src");
    }
  };
}
