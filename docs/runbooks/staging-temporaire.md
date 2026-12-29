# Livraison sans modification Supabase

Ajouter `[staging-local]` au titre du commit fusionné sur main pour choisir la préproduction temporaire. Sans ce marqueur, le circuit hébergé reste utilisé. Le marqueur `[release-prod]` conserve sa signification et demande la publication après les contrôles. Une modification sous `supabase/` depuis la version publique interdit cette voie, y compris les migrations et la configuration.

Le workflow Release staging démarre Supabase sur une machine GitHub éphémère, applique les migrations et les données de test, vérifie leur historique puis construit et lance Next.js sur la boucle locale avec APP_ENV=test. Les notifications et la synchronisation commerciale ne sont pas activées. Les contrôles portent sur le SHA, les pages, les redirections, les accès anonymes et la récupération de compte avec une adresse fictive. La pile et les volumes sont supprimés à la fin du job. Les changements apportés à ce circuit sont aussi testés sur la demande de fusion, sans accès aux secrets hébergés.

Release production exige la preuve du job temporaire réussi sur le même SHA de main. Elle compare l’historique de production avec Git en lecture seule et ne lance aucune migration dans ce mode. Avant la promotion, elle contrôle à nouveau le schéma, la version publique de départ et la tête de main. La candidate Vercel est construite sans bascule des domaines. Les contrôles applicatifs de la candidate et de la production restent obligatoires.

En cas d’erreur avant promotion, la version en ligne reste inchangée. Après une erreur de promotion, vérifier le domaine et /api/release-health avant toute reprise. Pour revenir en arrière, utiliser uniquement l’identifiant du déploiement précédent vérifié sur www.tr1pharma.com.
