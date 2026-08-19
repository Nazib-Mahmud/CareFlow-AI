# CareFlow AI — Gemini Setup (সহজ বাংলা)

CareFlow-এর core ML এবং local grounded assistant API key ছাড়াও চলে। কিন্তু ChatGPT-এর মতো open-ended conversational assistant চাইলে একটি Gemini API key লাগবে।

## Local Windows

1. Google AI Studio-তে নিজের Google account দিয়ে sign in করুন।
2. API Keys থেকে **Create API key** চাপুন এবং key copy করুন।
3. CareFlow folder-এর `SETUP-GEMINI.bat` double-click করুন।
4. key paste করে Enter দিন।
5. Script `.env` নিজে update করবে এবং Gemini connection test করবে।
6. SUCCESS দেখালে `RUN-CAREFLOW.bat` restart করুন।

Default model: `gemini-3.5-flash-lite`.

## Render deploy

`render.yaml`-এ `GEMINI_API_KEY` already `sync: false`। Blueprint deploy করার সময় Render secret value চাইলে Google AI Studio থেকে copy করা key paste করুন। Model automatically `gemini-3.5-flash-lite` থাকবে।

## Security

- API key GitHub-এ upload করবেন না।
- `.env` file share করবেন না।
- key screenshot-এ দেখাবেন না।
- key accidentally public হলে Google AI Studio থেকে revoke/replace করুন।
