// Seules les références publiques et des destinations fixes quittent www.
// Les liens d'accès et les sessions de commande restent sur leur domaine d'origine.
export const PRO_CATALOGUE = "https://pro.tr1pharma.com/vitrine";
export const PRO_BRANDS = PRO_CATALOGUE + "#marques";
export const PRO_LOGIN = "https://pro.tr1pharma.com/catalogue/connexion";
export const PRO_REQUEST_ACCESS = "https://pro.tr1pharma.com/catalogue/demander-acces";

// Identifiant historique, gamme, fiche publique TR1 Pro et éventuel alias EAN.
// Aucune requête, donnée d'officine ou sélection n'est recopiée dans l'URL.
const references: [string, string, string, string?][] = [
  ["8809968135562", "beauty-of-joseon", "fed562ac-5a20-4cf3-8873-a2e0bdba1cf9"],
  ["8809968130383", "beauty-of-joseon", "06d90e2c-8bb7-4bbf-83a9-cf7a5c498edf"],
  ["8809782558905", "beauty-of-joseon", "1128fd4f-c71a-4013-800c-268ecf976286"],
  ["8809968130864", "beauty-of-joseon", "7922f637-6939-4cc7-a12a-c3ee7119af6f"],
  ["8809968132592", "beauty-of-joseon", "06f53161-c888-4cc0-9086-35908e37d135"],
  ["8809738312872", "beauty-of-joseon", "801130ae-5ecf-498c-898a-fca2002d11f6"],
  ["8809968133124", "beauty-of-joseon", "4ffe699f-344b-473e-9030-40786a890226"],
  ["8809738316412", "beauty-of-joseon", "efe67cca-ac37-4bb0-a4e8-a7e5fd11d644"],
  ["8809968130918", "beauty-of-joseon", "69202e02-99ce-4062-b712-943ee8c7c5a3"],
  ["8809968136019", "beauty-of-joseon", "6a7eff87-6141-40ef-9c3a-a60a3677d5d0"],
  ["8809525249565", "beauty-of-joseon", "c048feaf-bc15-4e87-a482-415863613fdb"],
  ["8809954941498", "beauty-of-joseon", "0c152c61-3881-4647-83e4-80f4033eae69"],
  ["8809968130130", "beauty-of-joseon", "5aa5ea2c-2fd0-4ce1-b896-71832b5da947"],
  ["8809738310960", "beauty-of-joseon", "20f8708d-dd65-4653-bec1-2faa5bf1a7bb"],
  ["8809864752689", "beauty-of-joseon", "e1559227-e9f6-43bf-9958-9c97e41ae048"],
  ["8809738312728", "beauty-of-joseon", "a7588559-e44d-4062-96fd-ea588cbc38bc"],
  ["8809968130871", "beauty-of-joseon", "bf94a811-2fdc-4ae8-a3e3-bee421cfe4cb"],
  ["8809968130239", "beauty-of-joseon", "9feabc39-9125-434f-a492-f731c05aad57"],
  ["8809657114960", "beauty-of-joseon", "ba1abe61-62c3-45b7-b62c-b91868bff795"],
  ["8809968130895", "beauty-of-joseon", "a0fac0a5-7b46-4a1f-a315-61a02d37434b"],
  ["8809738314678", "beauty-of-joseon", "5ac1bef0-4596-428f-9e93-531c809e109a"],
  ["8809968132172", "beauty-of-joseon", "c2ff5aa5-962c-462f-b8eb-6f262686b4da"],
  ["8809968130123", "beauty-of-joseon", "c126b8bc-9a5e-4ced-92d1-731e005a46b6"],
  ["8809968130246", "beauty-of-joseon", "ed6afd37-d694-429c-ac7a-6527f6b328a5"],
  ["8809968136026", "beauty-of-joseon", "4715e2ad-ac92-40fc-b40f-17caee278d96"],
  ["8809875906477", "beauty-of-joseon", "fbdbcd78-8eb1-414f-8c5b-bf6566d20643"],
  ["8809864766884", "beauty-of-joseon", "031ad0d8-e432-4b5f-a194-e2c452b40bbc"],
  ["8809968133476", "beauty-of-joseon", "d929c9f3-5c29-4f12-9189-e4f663ad6349"],
  ["8809606851663", "beauty-of-joseon", "acfc897c-06e7-4410-810b-79e269a8fe31"],
  ["8809738316986", "beauty-of-joseon", "4c8c44e9-2a4c-49d2-ac43-5ca3fc904451"],
  ["8809738316993", "beauty-of-joseon", "28f4ca89-2b31-45d4-b82a-39e1a125ebba"],
  ["8809782555508", "beauty-of-joseon", "7d152c78-118c-413d-a25c-33d22c8e605d"],
  ["8809968130277", "beauty-of-joseon", "86b0c0ef-961c-435c-9e27-d5ea8c325934"],
  ["8809738316146", "beauty-of-joseon", "1b4cc33c-1243-4076-8b56-549d0cd4381c"],
  ["8809975190561", "beauty-of-joseon", "0d079c31-f5f4-401b-a954-184b6bbaa385"],
  ["8809968133193", "beauty-of-joseon", "17b96a60-ae09-40d1-89ba-5593ea0eb6d3"],
  ["8809968132523", "beauty-of-joseon", "a963b92d-59e4-4838-8d7d-073e0903faaa"],
  ["8809738316139", "beauty-of-joseon", "a7614527-3e71-40d4-97df-f4792096507a"],
  ["8809968130888", "beauty-of-joseon", "0e1947a6-a774-4a6a-81cd-7e1f46748d83"],
  ["8809968134763", "beauty-of-joseon", "edf6b86d-a6df-465a-b284-016abcb0fe41"],
  ["8809968133933", "beauty-of-joseon", "9a03fd89-e43d-4168-957e-fc297b7be61a"],
  ["8809937361718", "biodance", "aeefca6a-54f9-4cef-92f8-6baf71563d30"],
  ["biodance--caviar-pdrn-eye-patches--30-paires", "biodance", "26a96b6e-b24e-45d8-a3f2-8b40244804b6", "8809891186631"],
  ["biodance--caviar-pdrn-jelly-serum-mist--50-ml", "biodance", "670bff9f-d3b4-482f-973b-1aa313e29a82", "8809891186556"],
  ["biodance--caviar-pdrn-liposome-bubble-booster--95-ml", "biodance", "5293a2a7-1930-4294-9e91-d522b1909a54", "8809891187669"],
  ["biodance--cera-nol-gel-toner-pads--60-pads-140-g", "biodance", "3f786c42-071e-4b56-9ed1-4b8aad50abe9"],
  ["biodance--collagen-cleansing-oil--200-ml", "biodance", "05b678c9-7e8b-4b48-96e4-e3922612ada9"],
  ["biodance--collagen-gel-toner-pads--60-pads-140-g", "biodance", "a208b8d4-bc96-44a9-9127-eb0fee2909d8", "8809891184545"],
  ["biodance--collagen-peptide-eye-patches--30-paires", "biodance", "8dfefb64-9759-423e-b158-0c70ff471bb6", "8809891186655"],
  ["biodance--collagen-peptide-jelly-serum-mist--50-ml", "biodance", "678651ec-6b70-4510-ad1e-d90fd8b68064", "8809891186570"],
  ["biodance--collagen-peptide-liposome-bubble-booster--95-ml", "biodance", "ac0b5d63-c291-4c82-824b-75e41f2fdd60", "8809891187676"],
  ["biodance--first-synergy-toner--150-ml", "biodance", "a192adc7-8dc0-4d87-9e38-6588da973288"],
  ["8809937361725", "biodance", "973996aa-7a8b-493a-9669-1b1676278c11"],
  ["biodance--hydro-cera-nol-serum--30-ml", "biodance", "2ed37164-3ebd-4c58-86de-e3ac8d3791ca", "8809891185184"],
  ["biodance--hydro-ceramide-cleansing-powder--1-g-x-30-ea", "biodance", "45e4fa55-461b-44b4-9687-e53afd065883", "8809937361015"],
  ["biodance--micro-dual-serum-toner--150-ml", "biodance", "b57c6e7f-cdb5-4c74-a7d5-728fd36e385b"],
  ["biodance--pore-perfecting-collagen-peptide-cream--50-ml", "biodance", "459f35b9-e709-40e3-a91c-d102d255785c", "8809891184330"],
  ["biodance--pore-perfecting-collagen-peptide-serum--30-ml", "biodance", "db32c0f4-c09f-4b10-b4fe-05b037633c31", "8809891184316"],
  ["biodance--radiant-vita-niacinamide-cream--50-ml", "biodance", "f37a7df8-203b-45c3-bbba-c8dc7393078a", "8809891185078"],
  ["8809891184583", "biodance", "96e5765e-15b9-45db-9519-8d77a77980d8"],
  ["biodance--radiant-vita-niacinamide-serum--30-ml", "biodance", "39be2d7c-7117-4137-94ee-e39c756fafdc", "8809891185009"],
  ["8809891184569", "biodance", "c3bf9c43-65a7-4627-8db6-ad5afc6e1aeb"],
  ["biodance--refreshing-sea-kelp-serum--30-ml", "biodance", "6e300b46-fd0b-48fb-a010-80c5f9e07072", "8809891185030"],
  ["biodance--rejuvenating-caviar-pdrn-capsule-cream--50-ml", "biodance", "d9f987ff-20e0-4c6f-ae1b-16d67cf9e876", "8809891186617"],
  ["8809891184606", "biodance", "25e4ff55-476f-425c-aa4b-fefe4dc78230"],
  ["biodance--sea-kelp-gel-toner-pads--60-pads-140-g", "biodance", "43116907-d39d-4d1f-84f6-be121e07ae59"],
  ["biodance--skin-refining-mild-pha-toner--150-ml", "biodance", "3cc56256-1c97-442d-88bb-e1f1291b6953"],
  ["biodance--skin-glow-essence-cream--50-ml", "biodance", "91df2dc4-3db5-4fad-9809-9153f7c6e117"],
  ["biodance--vita-niacinamide-gel-toner-pads--60-pads-140-g", "biodance", "59a6e824-5ae3-43c8-87b8-3760eb7efd39"],
  ["8809447256795", "dr-althea", "353a5624-9579-4d5f-97c7-4c8852f16f9d"],
  ["8809447254609", "dr-althea", "d376499e-a52a-4ccd-986d-120660d1a300"],
  ["8809447256221", "dr-althea", "519ff704-f1eb-4e0d-9f37-9c19748d3f1c"],
  ["8809447256115", "dr-althea", "32f7eed3-db78-431c-8f3d-dff826fded76"],
  ["8809447256122", "dr-althea", "14c1c6a8-737d-4b9a-9f84-ad4f04bdb800"],
  ["8809447256238", "dr-althea", "75768a48-2697-4e97-b859-e80e5fd5d4b3"],
  ["8809447255828", "dr-althea", "ac39c039-19ef-4c81-b18f-364ea6a569a0"],
  ["8809447256191", "dr-althea", "151df739-43fa-45dd-a3bc-04bbecdae275"],
  ["8809447256085", "dr-althea", "99df8dfb-fdcc-449a-8e58-71edac91c53b"],
  ["8809447255729", "dr-althea", "5c8c72d0-ff18-4e19-84e0-731ac5ddb32d"],
  ["8809447255583", "dr-althea", "0224f839-dc48-4f1b-a667-1800984717bb"],
  ["8809447255101", "dr-althea", "f5844788-debe-44cb-9bf9-ad594dbd30b9"],
  ["8809447255989", "dr-althea", "8c3a00dc-5d8e-484f-8d7a-5684a1a59a1c"],
  ["8809447255743", "dr-althea", "383fce45-1da1-4aff-901b-5c2893a8b79c"],
  ["8809447251998", "dr-althea", "a1176cb6-a31b-49f0-ae25-e1ee78553cac"],
  ["8809447255040", "dr-althea", "7c279636-151e-4f9d-b0f5-e08654d47472"],
  ["8809447256412", "dr-althea", "5e596458-f09f-4929-8794-376cb3c42c97"],
  ["8809447255620", "dr-althea", "91d53518-30d4-4e1b-a118-ebfb9286dcd5"],
  ["8809447257068", "dr-althea", "213ad8e1-028b-4041-b1a7-5fd31fcb2e70"],
  ["8809447256658", "dr-althea", "00ba7312-3883-4698-954b-d8581a5f4408"],
];

const targets = new Map<string, string>();
for (const [ref, brand, id, ean] of references) {
  const url = PRO_CATALOGUE + "/brands/" + brand + "/produits/" + id;
  targets.set(ref, url);
  if (ean) targets.set(ean, url);
}

export function proProductUrl(ref: string): string | undefined {
  return targets.get(ref);
}
