using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace CampusGo.API.Data.Migrations;

/// <inheritdoc />
public partial class _20261222160000_Issue22DataModel : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql(
            """
            DO $$
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Sorties' AND column_name = 'TypeSortie'
                ) AND NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Sorties' AND column_name = 'Type'
                ) THEN
                    ALTER TABLE "Sorties" RENAME COLUMN "TypeSortie" TO "Type";
                ELSIF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Sorties' AND column_name = 'TypeSortie'
                ) AND EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Sorties' AND column_name = 'Type'
                ) THEN
                    IF EXISTS (
                        SELECT 1 FROM "Sorties"
                        WHERE "Type" IS NOT NULL AND "TypeSortie" IS NOT NULL
                          AND "Type" <> "TypeSortie"
                    ) THEN
                        RAISE EXCEPTION
                            'Cannot reconcile Sorties.Type and TypeSortie: conflicting values exist.';
                    END IF;

                    UPDATE "Sorties"
                    SET "Type" = "TypeSortie"
                    WHERE "Type" IS NULL AND "TypeSortie" IS NOT NULL;
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Sorties' AND column_name = 'Type'
                ) THEN
                    ALTER TABLE "Sorties" ADD COLUMN "Type" character varying(100);
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Sorties' AND column_name = 'PublicConcerne'
                ) THEN
                    ALTER TABLE "Sorties" ADD COLUMN "PublicConcerne" character varying(200);
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Sorties' AND column_name = 'DateRetour'
                ) THEN
                    ALTER TABLE "Sorties" ADD COLUMN "DateRetour" timestamp with time zone;
                END IF;

                IF EXISTS (
                    SELECT 1 FROM "Sorties"
                    WHERE length("Type") > 100 OR length("PublicConcerne") > 200
                ) THEN
                    RAISE EXCEPTION
                        'Cannot reconcile Sorties: Type or PublicConcerne exceeds the model length.';
                END IF;

                ALTER TABLE "Sorties"
                    ALTER COLUMN "Type" TYPE character varying(100),
                    ALTER COLUMN "PublicConcerne" TYPE character varying(200);
            END $$;
            """);

        migrationBuilder.Sql(
            """
            DO $$
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Reservations' AND column_name = 'CodeUnique'
                ) AND NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Reservations' AND column_name = 'CodeReservation'
                ) THEN
                    ALTER TABLE "Reservations" RENAME COLUMN "CodeUnique" TO "CodeReservation";
                ELSIF EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Reservations' AND column_name = 'CodeUnique'
                ) AND EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Reservations' AND column_name = 'CodeReservation'
                ) THEN
                    IF EXISTS (
                        SELECT 1 FROM "Reservations"
                        WHERE NULLIF(btrim("CodeReservation"), '') IS NOT NULL
                          AND NULLIF(btrim("CodeUnique"), '') IS NOT NULL
                          AND "CodeReservation" <> "CodeUnique"
                    ) THEN
                        RAISE EXCEPTION
                            'Cannot reconcile Reservations.CodeReservation and CodeUnique: conflicting values exist.';
                    END IF;

                    UPDATE "Reservations"
                    SET "CodeReservation" = "CodeUnique"
                    WHERE NULLIF(btrim("CodeReservation"), '') IS NULL
                      AND NULLIF(btrim("CodeUnique"), '') IS NOT NULL;
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Reservations' AND column_name = 'CodeReservation'
                ) THEN
                    ALTER TABLE "Reservations" ADD COLUMN "CodeReservation" character varying(64);
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Reservations' AND column_name = 'Presence'
                ) THEN
                    ALTER TABLE "Reservations" ADD COLUMN "Presence" integer;
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns
                    WHERE table_schema = current_schema()
                      AND table_name = 'Reservations' AND column_name = 'RangListeAttente'
                ) THEN
                    ALTER TABLE "Reservations" ADD COLUMN "RangListeAttente" integer;
                END IF;

                IF EXISTS (
                    SELECT 1 FROM "Reservations"
                    WHERE "CodeReservation" IS NULL OR btrim("CodeReservation") = ''
                       OR length("CodeReservation") > 64
                ) THEN
                    RAISE EXCEPTION
                        'Cannot reconcile Reservations: missing or overlong reservation codes require manual correction.';
                END IF;

                ALTER TABLE "Reservations"
                    ALTER COLUMN "CodeReservation" TYPE character varying(64),
                    ALTER COLUMN "CodeReservation" SET NOT NULL;

                IF to_regclass('"IX_Reservations_CodeUnique"') IS NOT NULL
                   AND NOT EXISTS (
                       SELECT 1 FROM information_schema.columns
                       WHERE table_schema = current_schema()
                         AND table_name = 'Reservations' AND column_name = 'CodeUnique'
                   )
                   AND to_regclass('"IX_Reservations_CodeReservation"') IS NULL THEN
                    ALTER INDEX "IX_Reservations_CodeUnique"
                        RENAME TO "IX_Reservations_CodeReservation";
                END IF;

                IF to_regclass('"IX_Reservations_CodeReservation"') IS NULL THEN
                    CREATE UNIQUE INDEX "IX_Reservations_CodeReservation"
                        ON "Reservations" ("CodeReservation");
                END IF;

                IF to_regclass('"IX_Reservations_SortieId"') IS NOT NULL THEN
                    DROP INDEX "IX_Reservations_SortieId";
                END IF;

                CREATE INDEX IF NOT EXISTS "IX_Reservations_SortieId_Statut"
                    ON "Reservations" ("SortieId", "Statut");

                CREATE UNIQUE INDEX IF NOT EXISTS "IX_Reservations_SortieId_RangListeAttente"
                    ON "Reservations" ("SortieId", "RangListeAttente")
                    WHERE "RangListeAttente" IS NOT NULL;
            END $$;
            """);

        migrationBuilder.Sql(
            """
            CREATE TABLE IF NOT EXISTS "Notifications" (
                "Id" integer GENERATED BY DEFAULT AS IDENTITY,
                "Type" integer NOT NULL,
                "DestinataireId" integer NOT NULL,
                "Contenu" text NOT NULL,
                "DateCreation" timestamp with time zone NOT NULL,
                "EtatEnvoi" integer NOT NULL,
                "DateEnvoi" timestamp with time zone,
                CONSTRAINT "PK_Notifications" PRIMARY KEY ("Id")
            );

            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Notifications"'::regclass
                      AND contype = 'f'
                      AND conname = 'FK_Notifications_Utilisateurs_DestinataireId'
                ) THEN
                    ALTER TABLE "Notifications"
                        ADD CONSTRAINT "FK_Notifications_Utilisateurs_DestinataireId"
                        FOREIGN KEY ("DestinataireId") REFERENCES "Utilisateurs" ("Id")
                        ON DELETE RESTRICT;
                END IF;
            END $$;

            CREATE INDEX IF NOT EXISTS "IX_Notifications_DestinataireId_DateCreation"
                ON "Notifications" ("DestinataireId", "DateCreation");
            CREATE INDEX IF NOT EXISTS "IX_Notifications_EtatEnvoi_DateCreation"
                ON "Notifications" ("EtatEnvoi", "DateCreation");
            CREATE INDEX IF NOT EXISTS "IX_Sorties_Statut_DateSortie"
                ON "Sorties" ("Statut", "DateSortie");
            CREATE UNIQUE INDEX IF NOT EXISTS "IX_Paiements_IdentifiantTransaction"
                ON "Paiements" ("IdentifiantTransaction")
                WHERE "IdentifiantTransaction" IS NOT NULL;
            """);

        migrationBuilder.Sql(
            """
            DO $$
            BEGIN
                IF EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Sorties"'::regclass
                      AND conname = 'CK_Sorties_NombrePlaces_Positive'
                ) AND NOT EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Sorties"'::regclass
                      AND conname = 'CK_Sorties_NombrePlaces'
                ) THEN
                    ALTER TABLE "Sorties"
                        RENAME CONSTRAINT "CK_Sorties_NombrePlaces_Positive"
                        TO "CK_Sorties_NombrePlaces";
                ELSIF EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Sorties"'::regclass
                      AND conname = 'CK_Sorties_NombrePlaces_Positive'
                ) THEN
                    ALTER TABLE "Sorties"
                        DROP CONSTRAINT "CK_Sorties_NombrePlaces_Positive";
                END IF;

                IF EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Sorties"'::regclass
                      AND conname = 'CK_Sorties_Prix_NonNegatif'
                ) AND NOT EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Sorties"'::regclass
                      AND conname = 'CK_Sorties_Prix'
                ) THEN
                    ALTER TABLE "Sorties"
                        RENAME CONSTRAINT "CK_Sorties_Prix_NonNegatif"
                        TO "CK_Sorties_Prix";
                ELSIF EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Sorties"'::regclass
                      AND conname = 'CK_Sorties_Prix_NonNegatif'
                ) THEN
                    ALTER TABLE "Sorties"
                        DROP CONSTRAINT "CK_Sorties_Prix_NonNegatif";
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Sorties"'::regclass
                      AND conname = 'CK_Sorties_NombrePlaces'
                ) THEN
                    IF EXISTS (SELECT 1 FROM "Sorties" WHERE "NombrePlaces" <= 0) THEN
                        RAISE EXCEPTION
                            'Cannot enforce positive sortie capacity: invalid values exist.';
                    END IF;

                    ALTER TABLE "Sorties"
                        ADD CONSTRAINT "CK_Sorties_NombrePlaces"
                        CHECK ("NombrePlaces" > 0);
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Sorties"'::regclass
                      AND conname = 'CK_Sorties_Prix'
                ) THEN
                    IF EXISTS (SELECT 1 FROM "Sorties" WHERE "Prix" < 0) THEN
                        RAISE EXCEPTION
                            'Cannot enforce non-negative sortie prices: invalid values exist.';
                    END IF;

                    ALTER TABLE "Sorties"
                        ADD CONSTRAINT "CK_Sorties_Prix"
                        CHECK ("Prix" >= 0);
                END IF;

                IF EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Sorties"'::regclass
                      AND conname = 'CK_Sorties_DateRetour_ApresDepart'
                ) THEN
                    IF EXISTS (
                        SELECT 1 FROM "Sorties"
                        WHERE "DateRetour" IS NOT NULL AND "DateRetour" <= "DateSortie"
                    ) THEN
                        RAISE EXCEPTION
                            'Cannot enforce strict return-after-departure: conflicting sortie dates exist.';
                    END IF;

                    ALTER TABLE "Sorties"
                        DROP CONSTRAINT "CK_Sorties_DateRetour_ApresDepart";
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Sorties"'::regclass
                      AND conname = 'CK_Sorties_DateRetour'
                ) THEN
                    ALTER TABLE "Sorties"
                        ADD CONSTRAINT "CK_Sorties_DateRetour"
                        CHECK ("DateRetour" IS NULL OR "DateRetour" > "DateSortie");
                END IF;

                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conrelid = '"Sorties"'::regclass
                      AND conname = 'CK_Sorties_DateLimiteReservation'
                ) THEN
                    IF EXISTS (
                        SELECT 1 FROM "Sorties"
                        WHERE "DateLimiteReservation" > "DateSortie"
                    ) THEN
                        RAISE EXCEPTION
                            'Cannot enforce reservation deadline: invalid sortie dates exist.';
                    END IF;

                    ALTER TABLE "Sorties"
                        ADD CONSTRAINT "CK_Sorties_DateLimiteReservation"
                        CHECK ("DateLimiteReservation" <= "DateSortie");
                END IF;
            END $$;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "Notifications");

        migrationBuilder.DropIndex(
            name: "IX_Sorties_Statut_DateSortie",
            table: "Sorties");

        migrationBuilder.DropCheckConstraint(
            name: "CK_Sorties_DateLimiteReservation",
            table: "Sorties");

        migrationBuilder.DropCheckConstraint(
            name: "CK_Sorties_DateRetour",
            table: "Sorties");

        migrationBuilder.DropCheckConstraint(
            name: "CK_Sorties_NombrePlaces",
            table: "Sorties");

        migrationBuilder.DropCheckConstraint(
            name: "CK_Sorties_Prix",
            table: "Sorties");

        migrationBuilder.DropIndex(
            name: "IX_Reservations_CodeReservation",
            table: "Reservations");

        migrationBuilder.DropIndex(
            name: "IX_Reservations_SortieId_RangListeAttente",
            table: "Reservations");

        migrationBuilder.DropColumn(
            name: "DateRetour",
            table: "Sorties");

        migrationBuilder.DropColumn(
            name: "PublicConcerne",
            table: "Sorties");

        migrationBuilder.DropColumn(
            name: "Type",
            table: "Sorties");

        migrationBuilder.DropColumn(
            name: "CodeReservation",
            table: "Reservations");

        migrationBuilder.DropColumn(
            name: "Presence",
            table: "Reservations");

        migrationBuilder.DropColumn(
            name: "RangListeAttente",
            table: "Reservations");
    }
}
