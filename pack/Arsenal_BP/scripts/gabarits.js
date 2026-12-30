// ===================== GABARITS DES CAMIONS =====================
// Deux familles : un seul grand tube (cam1 le géant, cam3 le Yars), ou deux tubes (cam2 le Zircon, cam4 l'Iskander, cam5 le conteneur).
// Au sein d'une famille, la levée, la bouche des tubes et l'encombrement sont les mêmes.
/** missiles acceptés, le premier est celui par défaut @type {Record<string, { deux: boolean, v: number[] }>} */
export const CAMIONS = { cam1: { deux: false, v: [13] }, cam2: { deux: true, v: [12] }, cam3: { deux: false, v: [21, 16, 17, 19, 20] }, cam4: { deux: true, v: [15] }, cam5: { deux: true, v: [22, 14, 18, 23, 24, 25] } };
export const camion = (b) => CAMIONS[b?.g];
export const duo = (b) => !!CAMIONS[b?.g]?.deux;
export const mono = (b) => CAMIONS[b?.g]?.deux === false;
