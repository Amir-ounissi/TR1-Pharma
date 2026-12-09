# Publication de la vitrine sans troisième projet Supabase

Ce workflow est **manuel**, sur `main`, dans le projet Vercel de **www.tr1pharma.com**. Il ne concerne pas le catalogue ni TR1 PHARMA V2. Il ne démarre pas lors de la fusion d’une PR. La release standard et son staging restent inchangés et obligatoires dès qu’un changement touche les migrations, les actions serveur, les données, le catalogue ou l’infrastructure.

## Première version autorisée par le manifeste

Le manifeste fixe le SHA candidat, le SHA précédemment déployé, l’ID Vercel actuellement en ligne et chaque empreinte de fichier du diff. Le correctif Next.js/cross-spawn déjà testé n’est accepté que dans ce SHA exact. Une nouvelle version exige une revue et une mise à jour du manifeste ; un changement hors périmètre est refusé.

L’ancien déploiement Vercel est bien une production et utilise le Supabase de production, mais sa route de santé observée rapporte `appEnv=staging` et aucun `releaseSha`. Cette signature historique est reconnue **uniquement** avec l’ID Vercel et le SHA Git épinglés. La candidate doit répondre `appEnv=production` et déclarer son SHA exact. Ne pas assouplir la règle si le domaine a changé entre-temps.

## Étapes

1. **Préparer** : après revue et fusion du circuit, ouvrir `Release vitrine seule`, choisir `prepare`, renseigner le SHA de l’application et `PREPARER_VITRINE`. Le workflow exige les trois jobs de la CI verte de ce SHA sur `main` (qualité, pgTAP et E2E, y compris les deux demandes sur base fictive). Il compare l’historique de production avec Git dans une transaction SQL **en lecture seule** et ne déclenche ni migration ni réconciliation HubSpot. Il construit une candidate de production avec `--skip-domain`, confirme sa protection et contrôle ses pages, ses deux formulaires sans soumission et son illustration. Le domaine reste sur l’ancienne version.
2. **Contrôler** : ouvrir l’URL protégée et vérifier le rendu ordinateur et mobile, les étapes et les deux accès. Ne pas soumettre de formulaire réel. Si une vérification échoue ou si la connexion Supabase n’est pas le pooler de session / la connexion directe TLS attendue, ne pas promouvoir.
3. **Publier** : seulement après décision explicite de mise en ligne, lancer le mode `publish` avec `PUBLIER_VITRINE`. Le même workflow reconstruit le SHA autorisé, teste cette candidate et promeut **cet ID exact** si la base publique n’a pas bougé. Il vérifie ensuite l’ID, le SHA, le Supabase et le HTML du domaine. Les secrets restent dans l’environnement GitHub `production` existant.
4. Si la promotion a été demandée mais que le contrôle final échoue, vérifier d’abord l’alias dans Vercel. Ne pas relancer à l’aveugle. Le manifeste conserve l’ID de l’ancien déploiement connu pour un retour contrôlé si nécessaire.

Ce circuit n’achète rien, ne réactive pas le staging Supabase et ne nécessite pas de troisième base. Il n’a pas vocation à publier des changements hors vitrine.
