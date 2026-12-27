# AgroDías authentication email templates

These templates are designed for Supabase Auth and use Go template conditionals.

## User language metadata

The web app stores `preferred_language` in Supabase Auth user metadata with one of:
- `es` — Spanish (default)
- `ar` — Arabic (right-to-left)
- `en` — English
- `fr` — French

New sign-ups save the language selected on the home page. On later sign-ins and when a signed-in user changes the site language, the preference is refreshed. The email templates read `{{ .Data.preferred_language }}`.

## Templates

- Confirm signup: `confirm-signup.html`
- Reset password: `reset-password.html`

In Supabase Dashboard, after a custom email sender is configured, copy each file's complete contents into the matching Auth email template.

Suggested localized subjects (use the same conditional branches if the subject editor accepts Go templates):

```gotemplate
{{ if eq .Data.preferred_language "ar" }}تأكيد حسابك في AgroDías{{ else if eq .Data.preferred_language "en" }}Confirm your AgroDías account{{ else if eq .Data.preferred_language "fr" }}Confirmez votre compte AgroDías{{ else }}Confirma tu cuenta de AgroDías{{ end }}
```

For password recovery:

```gotemplate
{{ if eq .Data.preferred_language "ar" }}إعادة تعيين كلمة مرور AgroDías{{ else if eq .Data.preferred_language "en" }}Reset your AgroDías password{{ else if eq .Data.preferred_language "fr" }}Réinitialisez votre mot de passe AgroDías{{ else }}Restablece tu contraseña de AgroDías{{ end }}
```

## Important deployment requirement

The HTML files in this repository do not configure Supabase by themselves. Supabase must be allowed to use a custom sender before these templates can be installed on a Free project created after 3 June 2026. Until a verified sending domain and SMTP credentials are connected and the templates are pasted into Supabase Auth, the live provider may continue sending its default email. Do not claim that localized email delivery is live until a real message is received and checked in all four languages.
