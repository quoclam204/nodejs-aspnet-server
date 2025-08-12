using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// EF Core với SQLite file: todos.db
builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseSqlite("Data Source=todos.db"));

// CORS cho front-end/khách
builder.Services.AddCors(opt => {
    opt.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

var app = builder.Build();
app.UseCors();

// Auto-migrate/EnsureCreated
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();

    if (!db.Todos.Any())
    {
        db.Todos.AddRange(
            new Todo { Title = "Ôn Node.js & ASP.NET Core", Completed = false },
            new Todo { Title = "Viết API To-Do bằng ASP.NET Core", Completed = true }
        );
        db.SaveChanges();
    }
}

// Endpoints CRUD
app.MapGet("/api/todos", async (AppDbContext db) =>
    await db.Todos.OrderBy(t => t.Id).ToListAsync());

app.MapGet("/api/todos/{id:int}", async (int id, AppDbContext db) =>
{
    var item = await db.Todos.FindAsync(id);
    return item is null ? Results.NotFound() : Results.Ok(item);
});

app.MapPost("/api/todos", async (TodoCreate dto, AppDbContext db) =>
{
    if (string.IsNullOrWhiteSpace(dto.Title)) return Results.BadRequest(new { message = "Title is required" });
    var item = new Todo { Title = dto.Title.Trim(), Completed = false };
    db.Todos.Add(item);
    await db.SaveChangesAsync();
    return Results.Created($"/api/todos/{item.Id}", item);
});

app.MapPut("/api/todos/{id:int}", async (int id, TodoUpdate dto, AppDbContext db) =>
{
    var item = await db.Todos.FindAsync(id);
    if (item is null) return Results.NotFound();

    if (dto.Title is not null) item.Title = dto.Title;
    if (dto.Completed is not null) item.Completed = dto.Completed.Value;

    await db.SaveChangesAsync();
    return Results.Ok(item);
});

app.MapDelete("/api/todos/{id:int}", async (int id, AppDbContext db) =>
{
    var item = await db.Todos.FindAsync(id);
    if (item is null) return Results.NotFound();
    db.Todos.Remove(item);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.MapPost("/api/todos/{id:int}/toggle", async (int id, AppDbContext db) =>
{
    var item = await db.Todos.FindAsync(id);
    if (item is null) return Results.NotFound();
    item.Completed = !item.Completed;
    await db.SaveChangesAsync();
    return Results.Ok(item);
});

app.Run();

record Todo
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public bool Completed { get; set; }
}

record TodoCreate(string Title);
record TodoUpdate(string? Title, bool? Completed);

class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }
    public DbSet<Todo> Todos => Set<Todo>();
}
