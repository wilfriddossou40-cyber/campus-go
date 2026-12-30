namespace CampusGo.API.Models;

public static class CatalogueEtudiant
{
    public static IReadOnlyList<string> Filieres { get; } = ["GI", "GC", "GT", "EGP", "EGMP", "GE"];
    public static IReadOnlyList<string> Niveaux { get; } = ["L1", "L2", "L3", "M1", "M2"];

    private static IReadOnlyList<string> NomsFilieresCompatibles { get; } =
        ["Informatique", "Génie logiciel", "Génie civil", "Administration"];

    public static string? NormaliserFiliere(string? valeur) =>
        Normaliser(valeur, Filieres.Concat(NomsFilieresCompatibles).ToArray());

    public static string? NormaliserNiveau(string? valeur) => Normaliser(valeur, Niveaux);

    private static string? Normaliser(string? valeur, IReadOnlyList<string> options)
    {
        var texte = valeur?.Trim();
        return options.FirstOrDefault(option => string.Equals(option, texte, StringComparison.OrdinalIgnoreCase));
    }
}
