using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BMPProject.Models
{
    public class Settings
    {
        public int Id { get; set; }
        public string UserId { get; set; }
        public string LastBitMapAlgoritm { get; set; }
        public string LastColorScheme { get; set; }
        public DateTime LastUpdateTime { get; set; }
        public string? OriginalImage { get; set; } 
        public string? SecretMassege { get; set; }

        public string? OutPutImage { get; set; }

    }
}
