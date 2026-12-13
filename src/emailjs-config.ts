/* =========================================================================
   EmailJS configuration + send - MEMBRERE portfolio contact form
   -------------------------------------------------------------------------
   THE EXISTING CONFIGURATION (ported verbatim from the owner's reference
   emailjs-config.js - nothing invented, nothing duplicated):

     publicKey         : YocnD2Bu57Bcf91rq
     serviceId         : service_z8mbo5q  (the Gmail-connected service; the
                                           recipient configured in this
                                           service's dashboard receives
                                           every message)
     contactTemplateId : template_2r3we0i

   The contact template's variables - the reference implementation's exact
   keys, in the template's own shape (the template itself is NOT changed):

     from_name    : the visitor's name            ("Your name" field)
     company_name : the visitor's company         (the "Company" field -
                    REQUIRED since the spam & validation pass: the form
                    refuses an empty value long before EmailJS is ever
                    called, so the template always renders a real
                    company, never a blank or "undefined")
     from_email   : the visitor's email address   ("Email address" field)
     message      : the visitor's message         ("What do you have in
                    mind?" field)

   SDK: the same public browser build the reference used, loaded ON DEMAND
   from the official CDN the first time a message is sent - no new npm
   dependency, no script tag in the page head, nothing requested until a
   visitor actually submits. The SDK initializes ONCE per page load with
   the public key; the guard below is the project's ONLY EmailJS
   initialization and sendContactEmail is its ONLY sending implementation
   (the contact form's submit handler is the sole caller).

   SECURITY NOTE: a publicKey is EmailJS's supported browser-side
   credential - it identifies the account to bill the send against and is
   designed to live in client code. No private key or secret lives
   anywhere in this file, and the recipient Gmail address is configured
   inside the EmailJS service/dashboard, never in code.

   SSR-SAFE: nothing touches window / document at module scope - every
   browser access happens inside the loader and send functions, which run
   only from the client-side submit handler.
   ========================================================================= */

export const EMAILJS_CONFIG = {
  publicKey: 'YocnD2Bu57Bcf91rq',
  serviceId: 'service_z8mbo5q',
  contactTemplateId: 'template_2r3we0i'
} as const;

/* The contact template's variables, in the template's own shape. */
export type ContactEmailParams = {
  from_name: string;
  company_name: string;
  from_email: string;
  message: string;
};

/* The public browser build's window surface - the reference implementation
   called it through window.emailjs as well. */
declare global {
  interface Window {
    emailjs?: {
      init: (options: { publicKey: string }) => void;
      send: (
        serviceId: string,
        templateId: string,
        params: Record<string, string>
      ) => Promise<unknown>;
    };
  }
}

const EMAILJS_SDK_SRC =
  'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';

/* One shared loader promise: the script is requested at most once, no
   matter how many sends happen. A failed load clears the promise so the
   next attempt can retry. */
let sdkLoadPromise: Promise<void> | null = null;
let sdkInitialized = false;

const loadEmailJS = (): Promise<void> => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(
      new Error('EmailJS can only send from the browser.')
    );
  }
  /* The SDK is already present (pre-loaded or a previous send) - done. */
  if (window.emailjs) return Promise.resolve();
  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = new Promise<void>((resolve, reject) => {
    /* Reuse a script tag another integration may already have added. */
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${EMAILJS_SDK_SRC}"]`
    );
    const script = existing ?? document.createElement('script');

    script.addEventListener(
      'load',
      () => {
        if (window.emailjs) {
          resolve();
        } else {
          sdkLoadPromise = null;
          reject(
            new Error('The EmailJS SDK loaded but did not initialize.')
          );
        }
      },
      { once: true }
    );
    script.addEventListener(
      'error',
      () => {
        sdkLoadPromise = null;
        reject(new Error('The EmailJS SDK could not be loaded.'));
      },
      { once: true }
    );

    if (!existing) {
      script.src = EMAILJS_SDK_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return sdkLoadPromise;
};

/* Load + initialize exactly once. (The reference initialized at module
   load whenever window.emailjs was present; the React form sends only
   from the submit handler, so the same single init happens lazily here -
   still one init per page load, never duplicated.) */
const ensureEmailJS = async (): Promise<void> => {
  await loadEmailJS();
  if (!sdkInitialized && window.emailjs) {
    window.emailjs.init({ publicKey: EMAILJS_CONFIG.publicKey });
    sdkInitialized = true;
  }
  const sdk = window.emailjs;
  if (!sdk) {
    throw new Error('EmailJS is not available.');
  }
};

/* THE send - the project's single EmailJS sending implementation. The
   contact form's submit handler awaits this and nothing else.

   CONFIRMATION GUARD (false-positive pass): the v4 SDK resolves with
   { status: 200, text: 'OK' } on acceptance. This wrapper resolves ONLY
   when EmailJS actually confirms the send (resolve without a status, or
   with a 2xx status) and THROWS with EmailJS's own response text when a
   resolved value ever carries a non-2xx status - so the form's success
   state is shown only after a confirmed delivery, and a failure can
   never be reported as success. */
export const sendContactEmail = async (
  params: ContactEmailParams
): Promise<void> => {
  await ensureEmailJS();
  const sdk = window.emailjs;
  if (!sdk) {
    throw new Error('EmailJS is not available.');
  }
  const result = (await sdk.send(
    EMAILJS_CONFIG.serviceId,
    EMAILJS_CONFIG.contactTemplateId,
    { ...params }
  )) as { status?: number; text?: string } | undefined;

  if (
    result &&
    typeof result.status === 'number' &&
    (result.status < 200 || result.status >= 300)
  ) {
    throw new Error(
      result.text || `EmailJS responded with status ${result.status}.`
    );
  }
};
