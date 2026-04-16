# 🚀 T-Ad Composer

**T-Ad Composer** is a professional management dashboard for Telegram Ad campaigns. It allows users to design ad creatives, polish them with AI, and generate automation scripts to target 100+ channels simultaneously on the Telegram Ads platform.

## ✨ Features

- **Ad Creative Studio**: Design high-converting ad text with character count validation.
- **AI Copywriter**: Integrated Genkit AI bot to polish your ad text for different tones.
- **Bulk Targeting**: Paste up to 100 Telegram channel links/handles and process them instantly.
- **Automation Bridge**: Generates a custom JavaScript automation script to fill fields on `ads.telegram.org` automatically.
- **Mission Control**: A streamlined deployment workflow with step-by-step instructions.
- **Bot Integration**: Get notified in Telegram when your campaigns are synced.

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS & ShadCN UI
- **Backend**: Firebase (Firestore & Auth)
- **AI**: Google Gemini via Genkit
- **Icons**: Lucide React

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ 
- A Firebase Project

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/MayankRaj103/t-ad-composer.git
   cd t-ad-composer
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   Create a `.env.local` file with your Firebase and Gemini API keys.

4. Run the development server:
   ```bash
   npm run dev
   ```

Open [http://localhost:9002](http://localhost:9002) with your browser to see the result.

## 🔒 Security Note

This application uses a "copy-paste" automation bridge to interact with the Telegram Ads platform. This is the most secure method as it doesn't require sharing your Telegram credentials or session tokens with third-party servers.
