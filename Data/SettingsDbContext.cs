using Microsoft.EntityFrameworkCore;
using NuGet.Configuration;
using System.Diagnostics.Metrics;

namespace BMPProject.Data
{
    public class SettingsDbContext : DbContext
    {
        public IConfiguration _config { get; set; }

        public SettingsDbContext(IConfiguration config)
        {
            _config = config;
        }
        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        {
            optionsBuilder.UseSqlServer(_config.GetConnectionString("DatabaseConnectionString"));
        }

        public DbSet<BMPProject.Models.Settings> Settings { get; set; }
    }
}
