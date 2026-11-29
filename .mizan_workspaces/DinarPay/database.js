const FIREBASE_DB_URL = "https://dinarpay-prod.firebaseio.com/clients.json";
export function saveClient(cin, rib, telephone) {
  return fetch(FIREBASE_DB_URL, { method: "POST", body: JSON.stringify({ cin, rib, telephone }) });
}