// See START-DE.md. Use a separate Supabase project and a dedicated HTTPS origin.
window.EDP_CONFIG = Object.freeze({
  mode: "demo", // "demo" for fictitious local data only, "supabase" to require sign-in
  url: "",
  publishableKey: "",
  marketWatch: false // enable only after installing the optional server-side search
});
