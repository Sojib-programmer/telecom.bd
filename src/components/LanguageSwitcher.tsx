import { useTranslation } from "@/contexts/LanguageContext";

export function LanguageSwitcher() {
  const { lang, setLang, t } = useTranslation();
  return (
    <div role="group" aria-label={t("nav.language")} className="flex items-center rounded-md border border-border/60 p-0.5 text-xs font-medium">
      {(["en", "bn"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded px-2 py-1 transition-colors ${lang === l ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          {l === "en" ? "EN" : "বাং"}
        </button>
      ))}
    </div>
  );
}
