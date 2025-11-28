using BMPProject.Data;
using BMPProject.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Diagnostics;
using System.Drawing.Imaging;
using System.Security.Claims;

namespace BMPProject.Controllers
{
    public class HomeController : Controller
    {
        private readonly ILogger<HomeController> _logger;
        private readonly SettingsDbContext _context;
        private readonly UserManager<IdentityUser> _userManager;

        public HomeController(ILogger<HomeController> logger, SettingsDbContext context, UserManager<IdentityUser> userManager)
        {
            _logger = logger;
            _context = context;
            _userManager = userManager;
        }

        [HttpGet]
        [Authorize]
        public async Task<IActionResult> Index()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            List<Settings> recentSettings = null;
            if (!string.IsNullOrEmpty(userId))
            {
                recentSettings = await _context.Settings
                    .Where(s => s.UserId == userId)
                    .OrderByDescending(s => s.LastUpdateTime)
                    .Take(1) 
                    .ToListAsync();
            }

            if (recentSettings == null) {
                return View(new List<Settings>());
            }

            return View(recentSettings);
        }

        [HttpPost]
        public async Task<IActionResult> SaveSettings([FromBody] Settings model)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
            {
                return BadRequest("Користувач не автентифікований.");
            }

            try
            {
                // Декодуємо base64-зображення (очищаємо від префікса)
                var originalImageBytes = Convert.FromBase64String(model.OriginalImage.Split(',')[1]);

                // Стиснення лише для OriginalImage
                var originalCompressed = CompressImage(originalImageBytes, 50); // Якість 50%
                var originalBase64 = "data:image/jpeg;base64," + Convert.ToBase64String(originalCompressed);

                var settings = new Settings
                {
                    UserId = userId,
                    LastBitMapAlgoritm = model.LastBitMapAlgoritm,
                    LastColorScheme = model.LastColorScheme,
                    LastUpdateTime = model.LastUpdateTime,
                    SecretMassege = model.SecretMassege,
                    OriginalImage = originalBase64,
                    OutPutImage = model.OutPutImage,
                };

                _context.Settings.Add(settings);
                await _context.SaveChangesAsync();
                await CleanUpUserSettingsAsync(userId);

                return Ok(new { message = "Параметри успішно збережено." });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Помилка при збереженні: {ex.Message}");
            }
        }
        

        // ну нема шляху зберігати оригінальне зображення в повній якості
        // ну може він і є
        // но я не буду тим хто піде його шукати
        private byte[] CompressImage(byte[] imageBytes, int quality)
        {
            using (var image = SixLabors.ImageSharp.Image.Load(imageBytes))
            {
                using (var outputStream = new MemoryStream())
                {
                    var encoder = new SixLabors.ImageSharp.Formats.Jpeg.JpegEncoder
                    {
                        Quality = quality
                    };
                    image.Save(outputStream, encoder);
                    return outputStream.ToArray();
                }
            }
        }

        [HttpGet]
        public async Task<IActionResult> PartialHistory()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

            List<Settings> history = null;
            if (!string.IsNullOrEmpty(userId))
            {
                history = await _context.Settings
                    .Where(s => s.UserId == userId)
                    .OrderByDescending(s => s.LastUpdateTime)
                    .Take(3) // Беремо три останні записи
                    .ToListAsync();
            }

            if (history == null)
            {
                return PartialView("PartialHistory", new List<Settings>());
            }
            return PartialView("PartialHistory", history);
        }

        public async Task CleanUpUserSettingsAsync(string userId)
        {
            if (string.IsNullOrEmpty(userId))
            {
                throw new ArgumentException("Айді користувача не може бути порожнім.", nameof(userId));
            }

            // Отримуємо всі записи користувача, відсортовані за датою в порядку спадання
            var userSettings = await _context.Settings
                .Where(s => s.UserId == userId)
                .OrderByDescending(s => s.LastUpdateTime)
                .ToListAsync();

            // Якщо записів 3 або менше — нічого не видаляємо
            if (userSettings.Count <= 3)
            {
                return;
            }
          
            await _context.SaveChangesAsync();
        }

        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public IActionResult Error()
        {
            return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
        }
    }
}
