# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

### M-Pesa Express sandbox

STK prompts use the Daraja sandbox API. Copy `.env.example` to `.env` for local development and configure these as **server-side**
environment variables (never `VITE_*`): `MPESA_CONSUMER_KEY`,
`MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`, and
`MPESA_CALLBACK_URL`. The callback must be a publicly reachable HTTPS URL at
`/api/mpesa/callback`; see [.env.example](./.env.example). The callback endpoint
acknowledges and logs the Daraja result code, but payment receipts still need to
be entered in checkout for reconciliation. In production, set the same values
using the host's server-side secret settings.

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
