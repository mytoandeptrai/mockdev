import type { LegalContent } from '../types';

export const en: LegalContent = {
  privacy: {
    title: 'Privacy Policy',
    description:
      'What personal data StaffMock collects, why, which service providers process it, how long it is kept, and how to access or delete it.',
    body: `
This policy explains what data {name} collects when you use {url}, why, and what you can do about it. {name} is operated by {operator} ("we"). Contact: [{email}](mailto:{email}).

## Data we collect

- **Account data:** your name and email address. You sign in with Google, so we receive your basic profile information (name and email address) from Google. We never see or store your Google password.
- **CV:** the PDF you upload, the text extracted from it, and the analysis and preparation roadmap generated from it.
- **Job descriptions:** the text or PDF you add when setting up an interview, and the CV match result.
- **Interview data:** the questions asked, your answers (typed, or transcribed from your voice), hints you requested, scores and feedback.
- **Saved questions:** the questions you save, with your answers, notes and review status.
- **Billing data:** your plan, usage counters, orders, amounts and payment status. We never receive or store your bank account or card details.
- **Technical data:** session cookies, your language preference, and server logs (IP address, browser, time of request) kept for security and troubleshooting.

## Voice

When you answer by voice, your speech is turned into text in one of two ways, depending on your browser and on how the service is configured:

- **In your browser:** speech recognition is performed by your browser's built-in feature, which may send audio to the browser vendor (for example Google for Chrome) under their own privacy policy. {name} receives only the resulting text.
- **By recording:** your answer is recorded (up to 3 minutes at a time) and sent through our servers to our AI provider (Google Gemini), which returns the text. The answer box tells you when your answer is being recorded.

In both cases {name} stores only the resulting text, never the audio.

## How we use your data

- To provide the service: analyse your CV, run mock interviews, generate hints and feedback, and show your history.
- To manage your plan, usage limits and payments.
- To keep the service secure, prevent abuse and fix problems.
- To contact you about your account or a request you sent us.

We do not sell your personal data, and we do not use it for advertising.

## AI processing

To analyse CVs and job descriptions, conduct interviews and write feedback, we send the relevant text (CV content, job description, interview questions and your answers) to a third-party AI model provider. Do not include information in your CV or answers that you are not comfortable having processed this way, such as identity numbers or confidential information belonging to an employer.

AI output can be inaccurate. Scores and feedback are for practice only.

## Service providers

| Provider | Purpose |
|---|---|
| Supabase | Authentication, database and CV file storage |
| Google (Gemini API) | AI analysis, interviewing, hints and feedback; turning recorded answers into text |
| An OpenAI-compatible backup AI provider | Used only when the primary AI provider is unavailable |
| Google (Sign in with Google) | Optional sign-in, when available |
| PayOS | Payment processing by bank transfer |
| Vercel | Hosting |

These providers may process data outside your country.

## Cookies

We use only the cookies needed to run the service: session cookies that keep you signed in, and a cookie that remembers your language. We do not use advertising or third-party analytics cookies.

## Retention

We keep your data for as long as your account exists. You can delete individual interviews and saved questions yourself. When your account is deleted, we delete your profile, CV files, interviews, saved questions and orders. Server logs and backups held by our providers expire on their own schedule.

## Your rights

You can ask us to access, correct, export or delete your data, or to delete your account, by emailing [{email}](mailto:{email}) from the address registered on your account.

## Children

{name} is not intended for anyone under 16.

## Changes

We may update this policy. The date above shows the latest version; material changes are announced on the site.
`,
  },
  terms: {
    title: 'Terms of Service',
    description:
      'The rules for using StaffMock: accounts, acceptable use, plans and payments, AI-generated content, content ownership and liability.',
    body: `
These terms apply when you use {name} at {url}, operated by {operator} ("we"). By creating an account or using the service you agree to them. Contact: [{email}](mailto:{email}).

## The service

{name} helps software engineers prepare for technical interviews: a question bank with answer guides, CV analysis, mock interviews with an AI interviewer, hints, feedback and progress history.

## Your account

- Provide accurate information and keep the Google account you sign in with secure. You are responsible for activity on your account.
- One person per account. Do not share or resell an account.
- You must be at least 16 years old.

## Acceptable use

You agree not to:

- copy, scrape or redistribute the content of the service in bulk;
- attempt to bypass usage limits, access other users' data, or disrupt the service;
- use the service to generate unlawful, harmful or infringing content;
- upload content you have no right to upload, including confidential documents of an employer.

We may block or delete an account that breaks these terms.

## AI-generated content

Interview questions, hints, scores, feedback and CV analysis are generated by AI models and may be inaccurate or incomplete. They are practice material, not professional advice and not a prediction or guarantee of any hiring outcome.

## Plans and payments

Paid plans are sold per period, are not renewed automatically, and are governed by the Payment and Refund Policy. Plan allowances and prices may change; a change does not affect a period you have already paid for.

## Your content

You keep ownership of your CV, job descriptions and answers. You give us permission to store and process them, including by sending them to our AI providers, solely to provide the service to you, as described in the Privacy Policy.

## Our content

The {name} name, logo, software and original content belong to us. Questions that come from third-party sources remain the property of their authors and are credited on the Content Sources page.

## Availability

The service is provided "as is". We try to keep it available but do not guarantee uninterrupted or error-free operation, and features may change.

## Liability

To the extent permitted by law, we are not liable for indirect or consequential losses, including lost job opportunities. Our total liability for a claim is limited to the amount you paid us in the three months before the claim.

## Termination

You can stop using the service at any time and ask us to delete your account. We may suspend or end access for breach of these terms.

## Governing law

These terms are governed by the laws of Vietnam.

## Changes

We may update these terms. Continuing to use the service after a change means you accept the new version.
`,
  },
  refund: {
    title: 'Payment and Refund Policy',
    description: 'How StaffMock plans are billed, how payment by bank transfer works, and when a refund is possible.',
    body: `
This policy covers paid plans on {name}. Questions: [{email}](mailto:{email}).

## How billing works

- Prices are in Vietnamese dong (VND) and are shown on the Pricing page.
- Each payment buys **one period**: 30 days for a monthly plan, 365 days for a yearly plan.
- Plans are **not renewed automatically**. When a period ends, your account returns to the free plan unless you buy another period.
- Your interview and CV-analysis allowance resets every 30 days on a paid plan and every calendar month on the free plan. Unused allowance does not carry over.
- Buying the plan you already have adds a period after the current one. Buying a different plan starts it immediately with a fresh allowance, and the remaining allowance of the old plan is lost.

## Payment

Payment is made by bank transfer through PayOS, by scanning a QR code. A payment link is valid for 15 minutes. Your plan is activated once the full amount is received. We do not receive or store your bank details.

If you transfer less than the order amount, the plan is not activated; contact us with your order code so we can resolve it.

## Refunds

**Payments are not refundable once the plan has been activated**, including when you do not use your allowance, or when you switch plans before a period ends.

We will refund, or fix the order at your choice, when the problem is on our side:

- you paid but the plan was not activated;
- you were charged more than once for the same order;
- a system error on our side made the paid plan unusable for a substantial part of the period.

## How to request

Email [{email}](mailto:{email}) from the address registered on your account with your order code and the transfer receipt. We will review the request and reply by email. Approved refunds are returned by bank transfer to the account the payment came from.
`,
  },
  sources: {
    title: 'Copyright and Content Sources',
    description:
      'Where the StaffMock interview questions come from, how each source is licensed and credited, and how to request removal of content.',
    body: `
The {name} question bank combines questions written for {name} with questions collected from public repositories. Every question that comes from an external source links to it from its own page.

## Sources

| Source | Author | License | Used for |
|---|---|---|---|
| [reactjs-interview-questions](https://github.com/sudheerj/reactjs-interview-questions) | Sudheer Jonna | MIT | React questions and answers |
| [javascript-interview-questions](https://github.com/sudheerj/javascript-interview-questions) | Sudheer Jonna | No license file published | JavaScript questions and answers |
| [angular-interview-questions](https://github.com/sudheerj/angular-interview-questions) | Sudheer Jonna | No license file published | Angular questions and answers |
| [vuejs-interview-questions](https://github.com/sudheerj/vuejs-interview-questions) | Sudheer Jonna | No license file published | Vue questions and answers |
| [system-design-primer](https://github.com/donnemartin/system-design-primer) | Donne Martin | CC BY 4.0 | System design exercises |
| [developer-roadmap](https://github.com/nilbuild/developer-roadmap) (roadmap.sh) | Kamran Ahmed | All rights reserved by the author | Backend and system design topic summaries |
| {name} | {name} | - | Questions generated with AI and reviewed for {name} |

Content from these sources may have been shortened, reformatted or categorised. Copyright in third-party content remains with its authors; {name} claims no ownership of it. Trademarks and product names mentioned in questions belong to their owners.

## Request removal or correction

If you are the author or rights holder of content shown on {name} and want it removed, corrected or credited differently, email [{email}](mailto:{email}) with:

- the address (URL) of the page or pages on {name};
- the original work and where it is published;
- your name and how you are connected to the work.

We remove or correct the content after verifying the request and confirm by email.

## Using {name} content

The {name} name, logo, software and the questions written for {name} belong to {name}. You may link to any page. Copying the question bank in bulk is not allowed.
`,
  },
  about: {
    title: 'About and Contact',
    description: 'What StaffMock is, who runs it, and how to get in touch about support, payments, privacy or content.',
    body: `
## About {name}

{name} is an AI mock interview platform for software engineers. You can study real interview questions with answer guides, get a preparation roadmap from your CV, practise timed interviews with an AI Tech Lead by voice or text, and review scored feedback.

{name} is built and operated by {operator}.

## Contact

Email: [{email}](mailto:{email})

Write to us about:

- **Support:** a problem with your account, an interview or a CV analysis.
- **Payments:** an order that was paid but not activated, or a refund request. Include your order code.
- **Privacy:** access to, correction or deletion of your data or account.
- **Content:** a wrong answer in the question bank, or a request to remove or credit content.
`,
  },
};
