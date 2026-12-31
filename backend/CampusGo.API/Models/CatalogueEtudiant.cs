namespace CampusGo.API.Models;

public static class CatalogueEtudiant
{
    public static IReadOnlyList<string> Filieres { get; } =
    [
        "Génie Informatique",
        "Génie Civil",
        "Entrepreneuriat et Gestion des Projets",
        "Gestion des Marchés Publics",
        "Génie Topographique"
    ];
    public static IReadOnlyList<string> Niveaux { get; } = ["L1", "L2", "L3", "M1", "M2"];

    public static string? NormaliserFiliere(string? valeur) => Normaliser(valeur, Filieres);

    public static string? NormaliserNiveau(string? valeur) => Normaliser(valeur, Niveaux);

    private static string? Normaliser(string? valeur, IReadOnlyList<string> options)
    {
        var texte = valeur?.Trim();
        return options.FirstOrDefault(option => string.Equals(option, texte, StringComparison.OrdinalIgnoreCase));
    }
}
