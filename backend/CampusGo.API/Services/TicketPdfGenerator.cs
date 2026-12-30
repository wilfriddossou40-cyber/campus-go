using System.Globalization;
using System.Text;
using CampusGo.API.Models;

namespace CampusGo.API.Services;

public static class TicketPdfGenerator
{
    private const int LargeurPortrait = 595;
    private const int HauteurPortrait = 842;
    private const int LargeurPaysage = 842;
    private const int HauteurPaysage = 595;

    public static byte[] GenererTicket(Ticket ticket)
    {
        var page = new PdfPage(LargeurPortrait, HauteurPortrait);
        page.Cadre(24, 24, 547, 794, "0.82 0.87 0.90");
        page.Rectangle(25, 662, 545, 155, "0.04 0.12 0.20");
        page.Rectangle(25, 810, 545, 7, "0.05 0.72 0.62");
        page.Texte(48, 780, 23, "CAMPUS GO", true, "1 1 1");
        page.Texte(49, 758, 9, "ISGG \u00B7 B\u00C9NIN", true, "0.42 0.91 0.83");
        page.Texte(48, 715, 9, "TICKET DE SORTIE", true, "0.75 0.83 0.90");
        page.Texte(48, 687, 17, Tronquer(ticket.SortieTitre, 48), true, "1 1 1");

        page.Rectangle(42, 596, 511, 48, "0.93 0.97 0.96");
        page.Texte(58, 625, 8, "CODE DU TICKET", true, "0.00 0.43 0.39");
        page.Texte(58, 605, 13, FormatNumero(ticket.Numero), true, "0.04 0.12 0.20");

        page.Texte(48, 560, 9, "\u00C9TUDIANT", true, "0.00 0.49 0.45");
        page.Texte(48, 537, 15, $"{ticket.Prenom} {ticket.Nom}", true);
        page.Texte(48, 516, 10, $"Matricule : {ticket.Matricule}");
        page.Texte(48, 497, 10, $"Fili\u00E8re : {ticket.Filiere}     Niveau : {ticket.Niveau}");
        page.Ligne(48, 478, 547, 478);

        page.Texte(48, 452, 9, "D\u00C9PART", true, "0.00 0.49 0.45");
        page.Texte(48, 429, 11, $"Date et heure : {ticket.DateSortie.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture)} \u00E0 {ticket.HeureDepart:HH\\:mm}");
        page.Texte(48, 407, 10, $"Lieu : {Tronquer(ticket.LieuDepart, 78)}");

        page.Rectangle(42, 315, 511, 48, "0.93 0.97 0.96");
        page.Texte(58, 344, 8, "MONTANT PAY\u00C9", true, "0.00 0.43 0.39");
        page.Texte(58, 324, 13, MontantLabel(ticket), true, "0.04 0.12 0.20");

        page.Texte(48, 278, 9, "\u00C0 PR\u00C9SENTER LE JOUR DE LA SORTIE", true, "0.00 0.49 0.45");
        page.Texte(48, 257, 9, "Pr\u00E9sentez ce ticket \u00E0 l'organisateur \u00E0 votre arriv\u00E9e.");
        page.Texte(48, 240, 9, "Votre carte d'\u00E9tudiant peut \u00EAtre demand\u00E9e pour v\u00E9rifier votre identit\u00E9.");
        page.Ligne(48, 82, 547, 82);
        page.Texte(48, 62, 8, "CAMPUS GO \u00B7 ISGG B\u00C9NIN", true, "0.00 0.43 0.39");
        page.Texte(405, 62, 8, "Billet personnel", false, "0.35 0.40 0.45");
        return AssemblerPdf([page]);
    }

    public static byte[] GenererListeParticipants(Sortie sortie, IReadOnlyList<Ticket> tickets, string? filiere = null)
    {
        var pages = new List<PdfPage>();
        var page = NouvellePage(sortie, tickets.Count, 1, filiere);
        pages.Add(page);
        var y = 362;
        var numero = 1;
        foreach (var ticket in tickets)
        {
            if (y < 48)
            {
                page = NouvellePage(sortie, tickets.Count, pages.Count + 1, filiere);
                pages.Add(page);
                y = 362;
            }

            if (numero % 2 == 0)
                page.Rectangle(28, y - 9, 786, 27, "0.96 0.98 0.98");

            page.Texte(39, y, 9, numero.ToString(CultureInfo.InvariantCulture), false, "0.35 0.40 0.45");
            page.Rectangle(67, y - 5, 157, 21, "0.88 0.96 0.94");
            page.Texte(74, y + 1, 9, FormatNumero(ticket.Numero), true, "0.00 0.38 0.34");
            page.Texte(239, y, 9, Tronquer(ticket.Matricule, 15));
            page.Texte(339, y, 9, Tronquer(ticket.Nom, 17));
            page.Texte(448, y, 9, Tronquer(ticket.Prenom, 15));
            page.Texte(562, y, 9, Tronquer(ticket.Filiere, 15));
            page.Texte(692, y, 9, Tronquer(ticket.Niveau, 12));
            page.Ligne(28, y - 10, 814, y - 10);
            y -= 28;
            numero++;
        }

        return AssemblerPdf(pages);
    }

    private static PdfPage NouvellePage(Sortie sortie, int total, int pageNumero, string? filiere)
    {
        var page = new PdfPage(LargeurPaysage, HauteurPaysage);
        page.Cadre(20, 20, 802, 555, "0.82 0.87 0.90");
        page.Rectangle(21, 500, 800, 75, "0.04 0.12 0.20");
        page.Rectangle(21, 568, 800, 7, "0.05 0.72 0.62");
        page.Texte(38, 543, 18, "CAMPUS GO", true, "1 1 1");
        page.Texte(39, 523, 9, "ISGG \u00B7 B\u00C9NIN", true, "0.42 0.91 0.83");
        page.Texte(525, 541, 14, "LISTE DES PARTICIPANTS", true, "1 1 1");

        page.Texte(34, 475, 14, Tronquer(sortie.Titre, 76), true, "0.04 0.12 0.20");
        page.Texte(34, 454, 9,
            $"D\u00E9part : {sortie.DateSortie.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture)} \u00E0 {sortie.HeureDebut:HH\\:mm}    Lieu : {Tronquer(sortie.Lieu, 62)}");
        page.Texte(34, 434, 9, $"Participants : {total}    Filtre : {(string.IsNullOrWhiteSpace(filiere) ? "Toutes les fili\u00E8res" : filiere)}");
        page.Texte(746, 434, 9, $"Page {pageNumero}", false, "0.35 0.40 0.45");
        page.Texte(34, 422, 10, $"Prix de la sortie : {sortie.Prix.ToString("N0", CultureInfo.GetCultureInfo("fr-FR"))} FCFA", true, "0.00 0.43 0.39");

        page.Rectangle(28, 386, 786, 28, "0.04 0.12 0.20");
        page.Texte(39, 397, 8, "N\u00B0", true, "1 1 1");
        page.Texte(74, 397, 8, "N\u00B0 TICKET", true, "1 1 1");
        page.Texte(239, 397, 8, "MATRICULE", true, "1 1 1");
        page.Texte(339, 397, 8, "NOM", true, "1 1 1");
        page.Texte(448, 397, 8, "PR\u00C9NOM", true, "1 1 1");
        page.Texte(562, 397, 8, "FILI\u00C8RE", true, "1 1 1");
        page.Texte(692, 397, 8, "NIVEAU", true, "1 1 1");
        return page;
    }

    private static string MontantLabel(Ticket ticket) => ticket.MontantPaye == 0
        ? "Gratuit"
        : $"{ticket.MontantPaye.ToString("N0", CultureInfo.GetCultureInfo("fr-FR"))} FCFA";

    private static string FormatNumero(string numero)
    {
        var code = numero.Replace("-", "", StringComparison.Ordinal).ToUpperInvariant();
        if (!code.StartsWith("CG", StringComparison.Ordinal) || code.Length != 14) return numero;
        return $"CG-{code[2..6]}-{code[6..10]}-{code[10..14]}";
    }

    private static string Tronquer(string value, int longueur) =>
        value.Length <= longueur ? value : value[..Math.Max(0, longueur - 1)] + "…";

    private static byte[] AssemblerPdf(IReadOnlyList<PdfPage> pages)
    {
        var regularFontId = 3 + pages.Count * 2;
        var boldFontId = regularFontId + 1;
        var objets = new List<byte[]>
        {
            Ascii("<< /Type /Catalog /Pages 2 0 R >>"),
            Ascii($"<< /Type /Pages /Kids [{string.Join(" ", Enumerable.Range(0, pages.Count).Select(index => $"{3 + index * 2} 0 R"))}] /Count {pages.Count} >>")
        };

        for (var index = 0; index < pages.Count; index++)
        {
            var pageId = 3 + index * 2;
            var contentId = pageId + 1;
            var page = pages[index];
            var content = Ascii(page.Contenu.ToString());
            objets.Add(Ascii($"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {page.Largeur} {page.Hauteur}] /Resources << /Font << /F1 {regularFontId} 0 R /F2 {boldFontId} 0 R >> >> /Contents {contentId} 0 R >>"));
            objets.Add(Concat(Ascii($"<< /Length {content.Length} >>\nstream\n"), content, Ascii("endstream")));
        }

        objets.Add(Ascii("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"));
        objets.Add(Ascii("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"));

        using var output = new MemoryStream();
        Write(output, Ascii("%PDF-1.4\n%CampusGo\n"));
        var offsets = new List<long> { 0 };
        for (var index = 0; index < objets.Count; index++)
        {
            offsets.Add(output.Position);
            Write(output, Ascii($"{index + 1} 0 obj\n"));
            Write(output, objets[index]);
            Write(output, Ascii("\nendobj\n"));
        }

        var xrefOffset = output.Position;
        Write(output, Ascii($"xref\n0 {objets.Count + 1}\n0000000000 65535 f \n"));
        foreach (var offset in offsets.Skip(1))
            Write(output, Ascii($"{offset:0000000000} 00000 n \n"));
        Write(output, Ascii($"trailer\n<< /Size {objets.Count + 1} /Root 1 0 R >>\nstartxref\n{xrefOffset}\n%%EOF"));
        return output.ToArray();
    }

    private static byte[] Ascii(string value) => Encoding.ASCII.GetBytes(value);

    private static byte[] Concat(params byte[][] items)
    {
        using var stream = new MemoryStream();
        foreach (var item in items) Write(stream, item);
        return stream.ToArray();
    }

    private static void Write(Stream stream, byte[] bytes) => stream.Write(bytes, 0, bytes.Length);

    private sealed class PdfPage(int largeur, int hauteur)
    {
        public int Largeur { get; } = largeur;
        public int Hauteur { get; } = hauteur;
        public StringBuilder Contenu { get; } = new();

        public void Texte(int x, int y, int taille, string value, bool gras = false, string couleur = "0 0 0")
        {
            var safe = value
                .Replace("—", "-")
                .Replace("–", "-")
                .Replace("’", "'")
                .Replace("\u00A0", " ")
                .Replace("\u202F", " ")
                .Replace("…", "...");
            var bytes = Encoding.Latin1.GetBytes(safe);
            Contenu.Append("BT /").Append(gras ? "F2" : "F1").Append(' ').Append(taille)
                .Append(" Tf ").Append(couleur).Append(" rg 1 0 0 1 ").Append(x).Append(' ').Append(y).Append(" Tm <")
                .Append(Convert.ToHexString(bytes)).Append("> Tj ET\n");
        }

        public void Rectangle(int x, int y, int largeur, int hauteur, string couleur) => Contenu
            .Append(couleur).Append(" rg ").Append(x).Append(' ').Append(y).Append(' ')
            .Append(largeur).Append(' ').Append(hauteur).Append(" re f\n");

        public void Cadre(int x, int y, int largeur, int hauteur, string couleur) => Contenu
            .Append(couleur).Append(" RG 1 w ").Append(x).Append(' ').Append(y).Append(' ')
            .Append(largeur).Append(' ').Append(hauteur).Append(" re S\n");

        public void Ligne(int x1, int y1, int x2, int y2) => Contenu
            .Append("0.75 w ").Append(x1).Append(' ').Append(y1).Append(" m ")
            .Append(x2).Append(' ').Append(y2).Append(" l S\n");
    }
}
