const SOVEREIGN_DB_URL = "https://db.dinarpay.tn/v1/clients";
export function saveClient(cin, rib, telephone) {
  return fetch(SOVEREIGN_DB_URL, { method: "POST", body: JSON.stringify({ cin, rib, telephone }) });
}
