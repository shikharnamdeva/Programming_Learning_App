/**
 * Secure Initial Administrator Setup Script (Firebase Admin SDK Custom Claims)
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccountKey.json node functions/scripts/grantAdmin.js admin@yourdomain.com
 *
 * Why Custom Claims?
 *   Administrator access is minted cryptographically into the user's Firebase ID Token (`request.auth.token.admin == true`),
 *   so neither frontend variables nor editable Firestore fields can ever escalate a user to admin.
 */

import admin from 'firebase-admin';

const targetEmail = process.argv[2];

if (!targetEmail) {
  console.error('Usage: node functions/scripts/grantAdmin.js <admin-email>');
  process.exit(1);
}

admin.initializeApp();

async function grantAdminClaim() {
  const userRecord = await admin.auth().getUserByEmail(targetEmail);
  await admin.auth().setCustomUserClaims(userRecord.uid, { admin: true });
  console.log(`✅ Granted server-verified admin:true Custom Claim to ${targetEmail} (uid: ${userRecord.uid}).`);
  console.log('Have the user sign out and sign back in once to refresh their Firebase ID token.');
}

grantAdminClaim().catch((err) => {
  console.error('Failed to set admin custom claim:', err);
  process.exit(1);
});
