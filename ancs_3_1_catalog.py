# Catalogue complet des 93 mesures / politiques du Référentiel ANCS v3.1 (ISO/IEC 27002:2022)

ANCS_3_1_POLICIES = [
    # =========================================================================
    # DOMAINE 5 : MESURES ORGANISATIONNELLES (37 politiques : 5.1 -> 5.37)
    # =========================================================================
    {"id": "5.1", "domain": "organisationnel", "title": "Politiques de sécurité de l'information", "mode": "Gouvernance"},
    {"id": "5.2", "domain": "organisationnel", "title": "Rôles et responsabilités liés à la sécurité de l'information (RSSI)", "mode": "Gouvernance"},
    {"id": "5.3", "domain": "organisationnel", "title": "Séparation des tâches", "mode": "Gouvernance"},
    {"id": "5.4", "domain": "organisationnel", "title": "Responsabilités de la direction", "mode": "Gouvernance"},
    {"id": "5.5", "domain": "organisationnel", "title": "Contacts avec les autorités (ANCS / CERT-TN)", "mode": "Gouvernance"},
    {"id": "5.6", "domain": "organisationnel", "title": "Contacts avec des groupes d'intérêt spéciaux", "mode": "Gouvernance"},
    {"id": "5.7", "domain": "organisationnel", "title": "Renseignement sur les menaces (Threat Intelligence)", "mode": "Gouvernance"},
    {"id": "5.8", "domain": "organisationnel", "title": "Sécurité de l'information dans la gestion de projet", "mode": "Gouvernance"},
    {"id": "5.9", "domain": "organisationnel", "title": "Inventaire des informations et autres actifs associés", "mode": "Gouvernance"},
    {"id": "5.10", "domain": "organisationnel", "title": "Utilisation acceptable des informations et autres actifs associés", "mode": "Gouvernance"},
    {"id": "5.11", "domain": "organisationnel", "title": "Restitution des actifs", "mode": "Gouvernance"},
    {"id": "5.12", "domain": "organisationnel", "title": "Classification des informations", "mode": "Gouvernance"},
    {"id": "5.13", "domain": "organisationnel", "title": "Marquage des informations", "mode": "Gouvernance"},
    {"id": "5.14", "domain": "organisationnel", "title": "Transfert d'informations", "mode": "AST + ML"},
    {"id": "5.15", "domain": "organisationnel", "title": "Contrôle d'accès", "mode": "AST + ML"},
    {"id": "5.16", "domain": "organisationnel", "title": "Gestion des identités", "mode": "Gouvernance"},
    {"id": "5.17", "domain": "organisationnel", "title": "Informations d'authentification", "mode": "AST + ML"},
    {"id": "5.18", "domain": "organisationnel", "title": "Droits d'accès", "mode": "Gouvernance"},
    {"id": "5.19", "domain": "organisationnel", "title": "Sécurité de l'information dans les relations avec les fournisseurs", "mode": "Gouvernance"},
    {"id": "5.20", "domain": "organisationnel", "title": "Prise en compte de la sécurité dans les accords fournisseurs", "mode": "Gouvernance"},
    {"id": "5.21", "domain": "organisationnel", "title": "Gestion de la sécurité dans la chaîne d'approvisionnement TIC", "mode": "Gouvernance"},
    {"id": "5.22", "domain": "organisationnel", "title": "Surveillance, revue et gestion des changements des services fournisseurs", "mode": "Gouvernance"},
    {"id": "5.23", "domain": "organisationnel", "title": "Sécurité de l'information pour l'utilisation de services en nuage (Cloud & Souveraineté)", "mode": "AST + ML"},
    {"id": "5.24", "domain": "organisationnel", "title": "Planification et préparation de la gestion des incidents", "mode": "Gouvernance"},
    {"id": "5.25", "domain": "organisationnel", "title": "Appréciation et décision sur les événements de sécurité", "mode": "Gouvernance"},
    {"id": "5.26", "domain": "organisationnel", "title": "Réponse aux incidents de sécurité de l'information", "mode": "Gouvernance"},
    {"id": "5.27", "domain": "organisationnel", "title": "Tirer des enseignements des incidents de sécurité", "mode": "Gouvernance"},
    {"id": "5.28", "domain": "organisationnel", "title": "Collecte de preuves numériques", "mode": "Gouvernance"},
    {"id": "5.29", "domain": "organisationnel", "title": "Sécurité de l'information pendant une perturbation", "mode": "Gouvernance"},
    {"id": "5.30", "domain": "organisationnel", "title": "Préparation des TIC pour la continuité d'activité (PCA / PRA)", "mode": "Gouvernance"},
    {"id": "5.31", "domain": "organisationnel", "title": "Exigences légales, statutaires, réglementaires et contractuelles", "mode": "Gouvernance"},
    {"id": "5.32", "domain": "organisationnel", "title": "Droits de propriété intellectuelle", "mode": "Gouvernance"},
    {"id": "5.33", "domain": "organisationnel", "title": "Protection des enregistrements", "mode": "Gouvernance"},
    {"id": "5.34", "domain": "organisationnel", "title": "Protection de la vie privée et des données à caractère personnel (DCP)", "mode": "AST + ML"},
    {"id": "5.35", "domain": "organisationnel", "title": "Revue indépendante de la sécurité de l'information", "mode": "Gouvernance"},
    {"id": "5.36", "domain": "organisationnel", "title": "Conformité aux politiques, règles et normes de sécurité", "mode": "Gouvernance"},
    {"id": "5.37", "domain": "organisationnel", "title": "Procédures d'exploitation documentées", "mode": "Gouvernance"},

    # =========================================================================
    # DOMAINE 6 : MESURES LIÉES AUX PERSONNES (8 politiques : 6.1 -> 6.8)
    # =========================================================================
    {"id": "6.1", "domain": "personnes", "title": "Sélection des candidats (vérification des antécédents)", "mode": "Gouvernance"},
    {"id": "6.2", "domain": "personnes", "title": "Termes et conditions d'emploi", "mode": "Gouvernance"},
    {"id": "6.3", "domain": "personnes", "title": "Sensibilisation, enseignement et formation à la sécurité", "mode": "Gouvernance"},
    {"id": "6.4", "domain": "personnes", "title": "Processus disciplinaire", "mode": "Gouvernance"},
    {"id": "6.5", "domain": "personnes", "title": "Responsabilités après la fin ou le changement d'emploi", "mode": "Gouvernance"},
    {"id": "6.6", "domain": "personnes", "title": "Accords de confidentialité ou de non-divulgation (NDA)", "mode": "Gouvernance"},
    {"id": "6.7", "domain": "personnes", "title": "Travail à distance sécurisé", "mode": "Gouvernance"},
    {"id": "6.8", "domain": "personnes", "title": "Déclaration des événements de sécurité par le personnel", "mode": "Gouvernance"},

    # =========================================================================
    # DOMAINE 7 : MESURES PHYSIQUES (14 politiques : 7.1 -> 7.14)
    # =========================================================================
    {"id": "7.1", "domain": "physique", "title": "Périmètres de sécurité physique", "mode": "Gouvernance"},
    {"id": "7.2", "domain": "physique", "title": "Contrôle des entrées physiques", "mode": "Gouvernance"},
    {"id": "7.3", "domain": "physique", "title": "Sécurisation des bureaux, salles et installations", "mode": "Gouvernance"},
    {"id": "7.4", "domain": "physique", "title": "Surveillance de la sécurité physique", "mode": "Gouvernance"},
    {"id": "7.5", "domain": "physique", "title": "Protection contre les menaces physiques et environnementales", "mode": "Gouvernance"},
    {"id": "7.6", "domain": "physique", "title": "Travail dans les zones sécurisées", "mode": "Gouvernance"},
    {"id": "7.7", "domain": "physique", "title": "Bureau propre et écran verrouillé", "mode": "Gouvernance"},
    {"id": "7.8", "domain": "physique", "title": "Emplacement et protection des matériels", "mode": "Gouvernance"},
    {"id": "7.9", "domain": "physique", "title": "Sécurité des actifs hors des locaux", "mode": "Gouvernance"},
    {"id": "7.10", "domain": "physique", "title": "Supports de stockage amovibles", "mode": "Gouvernance"},
    {"id": "7.11", "domain": "physique", "title": "Services généraux (alimentation, climatisation, télécoms)", "mode": "Gouvernance"},
    {"id": "7.12", "domain": "physique", "title": "Sécurité du câblage", "mode": "Gouvernance"},
    {"id": "7.13", "domain": "physique", "title": "Maintenance des matériels", "mode": "Gouvernance"},
    {"id": "7.14", "domain": "physique", "title": "Mise au rebut ou recyclage sécurisé des matériels", "mode": "Gouvernance"},

    # =========================================================================
    # DOMAINE 8 : MESURES TECHNOLOGIQUES (34 politiques : 8.1 -> 8.34)
    # =========================================================================
    {"id": "8.1", "domain": "technologique", "title": "Terminaux utilisateurs (Endpoint Security)", "mode": "Gouvernance"},
    {"id": "8.2", "domain": "technologique", "title": "Droits d'accès privilégiés (PAM)", "mode": "Gouvernance"},
    {"id": "8.3", "domain": "technologique", "title": "Restriction d'accès à l'information", "mode": "AST + ML"},
    {"id": "8.4", "domain": "technologique", "title": "Accès au code source", "mode": "Gouvernance"},
    {"id": "8.5", "domain": "technologique", "title": "Authentification sécurisée (2FA / MFA)", "mode": "AST + ML"},
    {"id": "8.6", "domain": "technologique", "title": "Gestion des capacités", "mode": "Gouvernance"},
    {"id": "8.7", "domain": "technologique", "title": "Protection contre les programmes malveillants", "mode": "Gouvernance"},
    {"id": "8.8", "domain": "technologique", "title": "Gestion des vulnérabilités techniques", "mode": "Gouvernance"},
    {"id": "8.9", "domain": "technologique", "title": "Gestion des configurations", "mode": "AST + ML"},
    {"id": "8.10", "domain": "technologique", "title": "Suppression des informations", "mode": "Gouvernance"},
    {"id": "8.11", "domain": "technologique", "title": "Masquage des données", "mode": "AST + ML"},
    {"id": "8.12", "domain": "technologique", "title": "Prévention de la fuite de données (DLP / Exfiltration)", "mode": "AST + ML"},
    {"id": "8.13", "domain": "technologique", "title": "Sauvegarde des informations", "mode": "Gouvernance"},
    {"id": "8.14", "domain": "technologique", "title": "Redondance des moyens de traitement de l'information", "mode": "Gouvernance"},
    {"id": "8.15", "domain": "technologique", "title": "Journalisation (Audit Logs horodatés UTC)", "mode": "AST + ML"},
    {"id": "8.16", "domain": "technologique", "title": "Activités de surveillance (SIEM / SOC)", "mode": "Gouvernance"},
    {"id": "8.17", "domain": "technologique", "title": "Synchronisation des horloges (NTP)", "mode": "Gouvernance"},
    {"id": "8.18", "domain": "technologique", "title": "Utilisation de programmes utilitaires à privilèges", "mode": "Gouvernance"},
    {"id": "8.19", "domain": "technologique", "title": "Installation de logiciels sur des systèmes opérationnels", "mode": "Gouvernance"},
    {"id": "8.20", "domain": "technologique", "title": "Sécurité des réseaux", "mode": "Gouvernance"},
    {"id": "8.21", "domain": "technologique", "title": "Sécurité des services réseau", "mode": "AST + ML"},
    {"id": "8.22", "domain": "technologique", "title": "Cloisonnement des réseaux et segmentation", "mode": "AST + ML"},
    {"id": "8.23", "domain": "technologique", "title": "Filtrage web", "mode": "Gouvernance"},
    {"id": "8.24", "domain": "technologique", "title": "Utilisation de la cryptographie et gestion des secrets/clés", "mode": "AST + ML"},
    {"id": "8.25", "domain": "technologique", "title": "Cycle de vie de développement sécurisé (SDLC)", "mode": "Gouvernance"},
    {"id": "8.26", "domain": "technologique", "title": "Exigences de sécurité des applications (contrôles métier & seuils)", "mode": "AST + ML"},
    {"id": "8.27", "domain": "technologique", "title": "Architecture et principes d'ingénierie de systèmes sécurisés", "mode": "Gouvernance"},
    {"id": "8.28", "domain": "technologique", "title": "Codage sécurisé", "mode": "AST + ML"},
    {"id": "8.29", "domain": "technologique", "title": "Tests de sécurité dans le développement et l'acceptation", "mode": "Gouvernance"},
    {"id": "8.30", "domain": "technologique", "title": "Développement externalisé", "mode": "Gouvernance"},
    {"id": "8.31", "domain": "technologique", "title": "Séparation des environnements de développement, test et production", "mode": "AST + ML"},
    {"id": "8.32", "domain": "technologique", "title": "Gestion des changements", "mode": "Gouvernance"},
    {"id": "8.33", "domain": "technologique", "title": "Protection des informations de test", "mode": "AST + ML"},
    {"id": "8.34", "domain": "technologique", "title": "Protection des systèmes d'information pendant les tests d'audit", "mode": "Gouvernance"},
]


def evaluate_all_93_policies(failed_control_ids: set[str], gov_flags: dict[str, bool] | None = None) -> list[dict]:
    """Évalue la conformité et la maturité (0-5) des 93 politiques ANCS 3.1."""
    gov_flags = gov_flags or {}
    evaluated = []
    for pol in ANCS_3_1_POLICIES:
        cid = pol["id"]
        if cid in failed_control_ids:
            status = "NON_CONFORME"
            maturity = 0.5
        elif pol["mode"] == "AST + ML":
            status = "CONFORME"
            maturity = 4.0
        else:
            # Politiques organisationnelles / humaines / physiques évaluées via gouvernance
            is_verified = (
                (cid in {"5.1", "5.2", "5.4"} and gov_flags.get("gov_rssi", False))
                or (cid in {"5.5", "5.24", "5.26"} and gov_flags.get("gov_incident", False))
                or (cid in {"5.31", "5.34"} and gov_flags.get("gov_inpdp", False))
                or (cid in {"5.29", "5.30"} and gov_flags.get("gov_pca", False))
            )
            status = "CONFORME" if is_verified else "À_VÉRIFIER_SOA"
            maturity = 3.5 if is_verified else 2.0

        evaluated.append({
            **pol,
            "status": status,
            "maturity": maturity,
        })
    return evaluated