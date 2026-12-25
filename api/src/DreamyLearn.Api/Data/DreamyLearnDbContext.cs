using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;
using OpenIddict.EntityFrameworkCore.Models;

namespace DreamyLearn.Api.Data;

public sealed class DreamyLearnDbContext(DbContextOptions<DreamyLearnDbContext> options) : DbContext(options)
{
    public DbSet<ParentAccount> ParentAccounts => Set<ParentAccount>();
    public DbSet<ChildProfile> ChildProfiles => Set<ChildProfile>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<StaffUser> StaffUsers => Set<StaffUser>();
    public DbSet<Island> Islands => Set<Island>();
    public DbSet<Level> Levels => Set<Level>();
    public DbSet<Lesson> Lessons => Set<Lesson>();
    public DbSet<LessonVersion> LessonVersions => Set<LessonVersion>();
    public DbSet<MediaAsset> MediaAssets => Set<MediaAsset>();
    public DbSet<PictureUpload> PictureUploads => Set<PictureUpload>();
    public DbSet<ContentProposal> ContentProposals => Set<ContentProposal>();
    public DbSet<ColoringPage> ColoringPages => Set<ColoringPage>();
    public DbSet<ArtKit> ArtKits => Set<ArtKit>();
    public DbSet<Scene> Scenes => Set<Scene>();
    public DbSet<SceneVersion> SceneVersions => Set<SceneVersion>();
    public DbSet<Voice> Voices => Set<Voice>();
    public DbSet<CurriculumTag> CurriculumTags => Set<CurriculumTag>();
    public DbSet<LessonCurriculum> LessonCurriculums => Set<LessonCurriculum>();
    public DbSet<ProgressEvent> ProgressEvents => Set<ProgressEvent>();
    public DbSet<LessonProgress> LessonProgresses => Set<LessonProgress>();
    public DbSet<LessonPractice> LessonPractices => Set<LessonPractice>();
    public DbSet<Reward> Rewards => Set<Reward>();
    public DbSet<ChildReward> ChildRewards => Set<ChildReward>();
    public DbSet<ChildPlayDay> ChildPlayDays => Set<ChildPlayDay>();
    public DbSet<AccessPass> AccessPasses => Set<AccessPass>();
    public DbSet<DeviceLink> DeviceLinks => Set<DeviceLink>();
    public DbSet<DeviceLinkCode> DeviceLinkCodes => Set<DeviceLinkCode>();
    public DbSet<LearningPath> LearningPaths => Set<LearningPath>();
    public DbSet<LearningPathItem> LearningPathItems => Set<LearningPathItem>();
    public DbSet<LearningPathChild> LearningPathChildren => Set<LearningPathChild>();
    public DbSet<SecondStep> SecondSteps => Set<SecondStep>();
    public DbSet<RecoveryCode> RecoveryCodes => Set<RecoveryCode>();
    public DbSet<KnownComputer> KnownComputers => Set<KnownComputer>();
    public DbSet<AiConnectRequest> AiConnectRequests => Set<AiConnectRequest>();
    public DbSet<GuestKey> GuestKeys => Set<GuestKey>();
    public DbSet<PasswordReset> PasswordResets => Set<PasswordReset>();
    public DbSet<SecurityEvent> SecurityEvents => Set<SecurityEvent>();
    public DbSet<AiSettings> AiSettings => Set<AiSettings>();
    public DbSet<AiCall> AiCalls => Set<AiCall>();
    public DbSet<AiUsageDay> AiUsageDays => Set<AiUsageDay>();
    public DbSet<AiCallCount> AiCallCounts => Set<AiCallCount>();
    public DbSet<MetricCounter> MetricCounters => Set<MetricCounter>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        ConfigureAccounts(modelBuilder);
        ConfigureContent(modelBuilder);
        ConfigureProgress(modelBuilder);
        ConfigurePaths(modelBuilder);
        ConfigureAccess(modelBuilder);
        ConfigureMetrics(modelBuilder);
        ConfigureArtCorner(modelBuilder);
        ConfigureScenes(modelBuilder);
        ConfigureAiAccess(modelBuilder);
        ConfigureSecondStep(modelBuilder);
        ConfigureAiSignIn(modelBuilder);
    }

    // OpenIddict brings its own four tables; here they only get names that say what they hold for us.
    private static void ConfigureAiSignIn(ModelBuilder modelBuilder)
    {
        modelBuilder.UseOpenIddict<Guid>();
        modelBuilder.Entity<OpenIddictEntityFrameworkCoreApplication<Guid>>().ToTable("ai_tool");
        modelBuilder.Entity<OpenIddictEntityFrameworkCoreAuthorization<Guid>>(entity =>
        {
            entity.ToTable("ai_connection");
            // The package only indexes by tool first; we ask by person.
            entity.HasIndex(connection => connection.Subject);
        });
        modelBuilder.Entity<OpenIddictEntityFrameworkCoreToken<Guid>>().ToTable("ai_token");
        modelBuilder.Entity<OpenIddictEntityFrameworkCoreScope<Guid>>().ToTable("ai_scope");

        modelBuilder.Entity<AiConnectRequest>(entity =>
        {
            entity.ToTable("ai_connect_request");
            entity.HasKey(request => request.Id);
            entity.Property(request => request.Id).ValueGeneratedNever();
            entity.Property(request => request.ToolId).HasMaxLength(100);
            entity.Property(request => request.Query).HasMaxLength(2_000);
            entity.Property(request => request.AnswerHash).HasMaxLength(64);
            entity.HasIndex(request => request.AnswerHash).IsUnique();
            entity.HasOne<StaffUser>().WithMany().HasForeignKey(request => request.StaffId).OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void ConfigureSecondStep(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<SecondStep>(entity =>
        {
            entity.ToTable("second_step");
            entity.HasKey(step => step.StaffId);
            entity.Property(step => step.StaffId).ValueGeneratedNever();
            entity.HasOne<StaffUser>().WithOne().HasForeignKey<SecondStep>(step => step.StaffId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<RecoveryCode>(entity =>
        {
            entity.ToTable("recovery_code");
            entity.HasKey(code => code.Hash);
            entity.Property(code => code.Hash).HasMaxLength(64);
            entity.HasIndex(code => code.StaffId);
            entity.HasOne<StaffUser>().WithMany().HasForeignKey(code => code.StaffId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<KnownComputer>(entity =>
        {
            entity.ToTable("known_computer");
            entity.HasKey(computer => computer.Hash);
            entity.Property(computer => computer.Hash).HasMaxLength(64);
            entity.HasIndex(computer => computer.StaffId);
            entity.HasOne<StaffUser>().WithMany().HasForeignKey(computer => computer.StaffId).OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void ConfigureAiAccess(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<GuestKey>(entity =>
        {
            entity.ToTable("guest_key");
            entity.HasKey(key => key.Id);
            entity.Property(key => key.Id).ValueGeneratedNever();
            entity.Property(key => key.Hash).HasMaxLength(64);
            entity.HasIndex(key => key.Hash).IsUnique();
            entity.HasIndex(key => key.StaffId);
            entity.HasOne<StaffUser>().WithMany().HasForeignKey(key => key.StaffId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PasswordReset>(entity =>
        {
            entity.ToTable("password_reset");
            entity.HasKey(reset => reset.Hash);
            entity.Property(reset => reset.Hash).HasMaxLength(64);
            entity.HasIndex(reset => reset.StaffId);
            entity.HasOne<StaffUser>().WithMany().HasForeignKey(reset => reset.StaffId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<SecurityEvent>(entity =>
        {
            entity.ToTable("security_event");
            entity.HasKey(entry => entry.Id);
            entity.Property(entry => entry.Id).ValueGeneratedNever();
            entity.Property(entry => entry.Kind).HasMaxLength(40);
            entity.Property(entry => entry.Detail).HasMaxLength(100);
            entity.HasIndex(entry => entry.At);
        });

        modelBuilder.Entity<AiCall>(entity =>
        {
            entity.ToTable("ai_call");
            entity.HasKey(call => call.Id);
            entity.Property(call => call.Id).ValueGeneratedNever();
            entity.Property(call => call.Client).HasMaxLength(LessonVersion.MaxToolNameLength);
            entity.Property(call => call.Tool).HasMaxLength(60);
            entity.Property(call => call.Code).HasMaxLength(60);
            entity.Property(call => call.Outcome).HasConversion<string>().HasMaxLength(20);
            entity.HasIndex(call => call.At);
            entity.HasIndex(call => new { call.StaffId, call.At });
            entity.HasOne<StaffUser>().WithMany().HasForeignKey(call => call.StaffId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<AiUsageDay>(entity =>
        {
            entity.ToTable("ai_usage_day");
            entity.HasKey(total => new { total.Day, total.StaffId, total.Client, total.Tool });
            entity.Property(total => total.Client).HasMaxLength(LessonVersion.MaxToolNameLength);
            entity.Property(total => total.Tool).HasMaxLength(60);
            entity.HasOne<StaffUser>().WithMany().HasForeignKey(total => total.StaffId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<AiCallCount>(entity =>
        {
            entity.ToTable("ai_call_count");
            entity.HasKey(count => new { count.Who, count.Window, count.StartsAt });
            entity.Property(count => count.Window).HasConversion<string>().HasMaxLength(10);
        });

        modelBuilder.Entity<AiSettings>(entity =>
        {
            entity.ToTable("ai_settings", table => table.HasCheckConstraint("ck_ai_settings_only_one", $"id = {Entities.AiSettings.OnlyId}"));
            entity.HasKey(settings => settings.Id);
            entity.Property(settings => settings.Id).ValueGeneratedNever();
        });
    }

    private static void ConfigureScenes(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Scene>(entity =>
        {
            entity.ToTable("scene");
            entity.HasKey(scene => scene.Id);
            entity.Property(scene => scene.Id).ValueGeneratedNever();
            entity.Property(scene => scene.Slug).HasMaxLength(40);
            entity.HasIndex(scene => scene.Slug).IsUnique();
            entity.Property(scene => scene.NameJson).HasColumnType("jsonb");
            entity.Property(scene => scene.DraftJson).HasColumnType("jsonb");
            entity.Property(scene => scene.RowVersion).HasColumnName("xmin").IsRowVersion();
            entity.HasMany(scene => scene.Versions)
                .WithOne()
                .HasForeignKey(version => version.SceneId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<SceneVersion>(entity =>
        {
            entity.ToTable("scene_version");
            entity.HasKey(version => new { version.SceneId, version.Version });
            entity.Property(version => version.ContentJson).HasColumnType("jsonb");
        });
    }

    private static void ConfigureArtCorner(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ColoringPage>(entity =>
        {
            entity.ToTable("coloring_page");
            entity.HasKey(page => page.Id);
            entity.Property(page => page.Id).ValueGeneratedNever();
            entity.Property(page => page.NameJson).HasColumnType("jsonb");
            entity.Property(page => page.Theme).HasMaxLength(20);
            entity.Property(page => page.RowVersion).HasColumnName("xmin").IsRowVersion();
            entity.HasOne<MediaAsset>()
                .WithMany()
                .HasForeignKey(page => page.MediaId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<ArtKit>(entity =>
        {
            entity.ToTable("art_kit", table => table.HasCheckConstraint("ck_art_kit_only_one", $"id = {ArtKit.OnlyId}"));
            entity.HasKey(kit => kit.Id);
            entity.Property(kit => kit.Id).ValueGeneratedNever();
            entity.Property(kit => kit.BoxesJson).HasColumnType("jsonb");
            entity.Property(kit => kit.SizesJson).HasColumnType("jsonb");
            entity.Property(kit => kit.RowVersion).HasColumnName("xmin").IsRowVersion();
        });
    }

    private static void ConfigurePaths(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<LearningPath>(entity =>
        {
            entity.ToTable("learning_path");
            entity.HasKey(path => path.Id);
            entity.Property(path => path.Id).ValueGeneratedNever();
            entity.Property(path => path.Title).HasMaxLength(40);
            entity.HasOne<ParentAccount>()
                .WithMany()
                .HasForeignKey(path => path.ParentId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasMany(path => path.Items)
                .WithOne()
                .HasForeignKey(item => item.PathId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<LearningPathItem>(entity =>
        {
            entity.ToTable("learning_path_item");
            entity.HasKey(item => new { item.PathId, item.Position });
            entity.HasIndex(item => new { item.PathId, item.LessonId }).IsUnique();
            entity.HasOne<Lesson>()
                .WithMany()
                .HasForeignKey(item => item.LessonId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // The key is the child alone: a child has one path at a time.
        modelBuilder.Entity<LearningPathChild>(entity =>
        {
            entity.ToTable("learning_path_child");
            entity.HasKey(given => given.ChildId);
            entity.HasOne<ChildProfile>()
                .WithMany()
                .HasForeignKey(given => given.ChildId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne<LearningPath>()
                .WithMany()
                .HasForeignKey(given => given.PathId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void ConfigureAccess(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<AccessPass>(entity =>
        {
            entity.ToTable("access_pass");
            entity.HasKey(pass => pass.Id);
            entity.Property(pass => pass.Id).ValueGeneratedNever();
            entity.HasOne<ChildProfile>()
                .WithMany()
                .HasForeignKey(pass => pass.ChildId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<DeviceLink>(entity =>
        {
            entity.ToTable("device_link");
            entity.HasKey(link => link.Id);
            entity.Property(link => link.TokenHash).HasMaxLength(64);
            entity.Property(link => link.DeviceKind).HasMaxLength(20);
            entity.HasIndex(link => link.TokenHash).IsUnique();
            entity.HasOne<ChildProfile>()
                .WithMany()
                .HasForeignKey(link => link.ChildId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<DeviceLinkCode>(entity =>
        {
            entity.ToTable("device_link_code");
            entity.HasKey(code => code.Id);
            entity.Property(code => code.CodeHash).HasMaxLength(64);
            entity.HasIndex(code => code.CodeHash).IsUnique();
            entity.HasOne<ChildProfile>()
                .WithMany()
                .HasForeignKey(code => code.ChildId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void ConfigureMetrics(ModelBuilder modelBuilder) =>
        modelBuilder.Entity<MetricCounter>(entity =>
        {
            entity.ToTable("metric_counter");
            entity.HasKey(counter => new { counter.Day, counter.Name, counter.Bucket, counter.Device });
            entity.Property(counter => counter.Name).HasMaxLength(40);
            entity.Property(counter => counter.Bucket).HasMaxLength(40);
            entity.Property(counter => counter.Device).HasMaxLength(20);
        });

    private static void ConfigureAccounts(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ParentAccount>(entity =>
        {
            entity.ToTable("parent_account");
            entity.HasKey(parent => parent.Id);
            entity.Property(parent => parent.Email).HasMaxLength(320);
            entity.Property(parent => parent.ConsentVersion).HasMaxLength(20);
            entity.Property(parent => parent.GrownUpPinHash).HasMaxLength(200);
            entity.HasIndex(parent => parent.Email).IsUnique();
            entity.HasMany(parent => parent.Children)
                .WithOne()
                .HasForeignKey(child => child.ParentId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.ToTable("refresh_token");
            entity.HasKey(token => token.Id);
            entity.HasIndex(token => token.TokenHash).IsUnique();
            entity.HasIndex(token => token.FamilyId);
            entity.HasIndex(token => token.ParentId);
            entity.Property(token => token.AccountKind).HasConversion<string>().HasDefaultValue(AccountKind.Parent);
        });

        modelBuilder.Entity<ChildProfile>(entity =>
        {
            entity.ToTable("child_profile");
            entity.HasKey(child => child.Id);
            entity.Property(child => child.Nickname).HasMaxLength(40);
            entity.HasOne<Voice>()
                .WithMany()
                .HasForeignKey(child => child.VoiceEnId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<Voice>()
                .WithMany()
                .HasForeignKey(child => child.VoiceViId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<StaffUser>(entity =>
        {
            entity.ToTable("staff_user", table =>
            {
                table.HasCheckConstraint(
                    "ck_staff_user_only_guests_without_sign_in",
                    "(role = 'Guest') = (email IS NULL) AND (role = 'Guest') = (password_hash IS NULL)");
                table.HasCheckConstraint(
                    "ck_staff_user_outsiders_have_a_state",
                    "role NOT IN ('Contributor', 'Guest') OR access_state IS NOT NULL");
            });
            entity.HasKey(staff => staff.Id);
            entity.Property(staff => staff.Email).HasMaxLength(320);
            entity.HasIndex(staff => staff.Email).IsUnique();
            entity.Property(staff => staff.Role).HasConversion<string>();
            entity.Property(staff => staff.AccessState).HasConversion<string>().HasMaxLength(20);
            entity.Property(staff => staff.Name).HasMaxLength(80);
            entity.Property(staff => staff.Reason).HasMaxLength(500);
            entity.Property(staff => staff.Note).HasMaxLength(500);
            entity.Property(staff => staff.TermsVersion).HasMaxLength(20);
            entity.Property(staff => staff.CheckWord).HasMaxLength(40);
        });
    }

    private static void ConfigureContent(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Island>(entity =>
        {
            entity.ToTable("island");
            entity.HasKey(island => island.Id);
            entity.Property(island => island.Slug).HasMaxLength(100);
            entity.HasIndex(island => island.Slug).IsUnique();
            entity.Property(island => island.NameJson).HasColumnType("jsonb");
            entity.Property(island => island.Status).HasConversion<string>();
            entity.HasOne<Scene>()
                .WithMany()
                .HasForeignKey(island => island.SceneId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasMany(island => island.Levels)
                .WithOne()
                .HasForeignKey(level => level.IslandId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Level>(entity =>
        {
            entity.ToTable("level");
            entity.HasKey(level => level.Id);
            entity.Property(level => level.ContentLanguage).HasMaxLength(2);
            entity.Property(level => level.TitleJson).HasColumnType("jsonb");
            entity.HasMany(level => level.Lessons)
                .WithOne()
                .HasForeignKey(lesson => lesson.LevelId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Lesson>(entity =>
        {
            entity.ToTable("lesson");
            entity.HasKey(lesson => lesson.Id);
            entity.Property(lesson => lesson.Slug).HasMaxLength(100);
            entity.HasIndex(lesson => lesson.Slug).IsUnique();
            entity.HasIndex(lesson => lesson.LevelId);
            entity.Property(lesson => lesson.TitleJson).HasColumnType("jsonb");
            entity.HasOne<Scene>()
                .WithMany()
                .HasForeignKey(lesson => lesson.SceneId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasMany(lesson => lesson.Versions)
                .WithOne()
                .HasForeignKey(version => version.LessonId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<LessonVersion>(entity =>
        {
            entity.ToTable("lesson_version");
            entity.HasKey(version => version.Id);
            entity.HasIndex(version => new { version.LessonId, version.Version }).IsUnique();
            entity.Property(version => version.ContentJson).HasColumnType("jsonb");
            entity.Property(version => version.MadeWith).HasMaxLength(LessonVersion.MaxToolNameLength);
            entity.Property(version => version.Status).HasConversion<string>();
            entity.Property(version => version.RowVersion).HasColumnName("xmin").IsRowVersion();
            entity.HasOne<StaffUser>()
                .WithMany()
                .HasForeignKey(version => version.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<StaffUser>()
                .WithMany()
                .HasForeignKey(version => version.ReviewerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<ContentProposal>(entity =>
        {
            entity.ToTable("content_proposal", table => table.HasCheckConstraint(
                "ck_content_proposal_decided_has_a_time",
                "status NOT IN ('Accepted', 'Declined') OR decided_at IS NOT NULL"));
            entity.HasKey(proposal => proposal.Id);
            entity.Property(proposal => proposal.Id).ValueGeneratedNever();
            entity.Property(proposal => proposal.Kind).HasMaxLength(20);
            entity.Property(proposal => proposal.Title).HasMaxLength(ContentProposal.MaxTitleLength);
            entity.Property(proposal => proposal.ContentJson).HasColumnType("jsonb");
            entity.Property(proposal => proposal.BasedOn).HasMaxLength(ContentProposal.MaxMarkLength);
            entity.Property(proposal => proposal.Status).HasConversion<string>().HasMaxLength(20);
            entity.Property(proposal => proposal.Note).HasMaxLength(ContentProposal.MaxNoteLength);
            entity.Property(proposal => proposal.MadeWith).HasMaxLength(LessonVersion.MaxToolNameLength);
            // Ids grow with time, so they also give the order.
            entity.HasIndex(proposal => new { proposal.Status, proposal.Id });
            entity.HasIndex(proposal => new { proposal.StaffId, proposal.Id });
            entity.HasOne<StaffUser>()
                .WithMany()
                .HasForeignKey(proposal => proposal.StaffId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<MediaAsset>(entity =>
        {
            entity.ToTable("media_asset", table => table.HasCheckConstraint(
                "ck_media_asset_owned_has_a_time",
                "owner_id IS NULL OR uploaded_at IS NOT NULL"));
            entity.HasKey(asset => asset.Id);
            entity.Property(asset => asset.Kind).HasConversion<string>();
            entity.Property(asset => asset.Name).HasMaxLength(MediaAsset.MaxNameLength);
            entity.HasOne<Voice>()
                .WithMany()
                .HasForeignKey(asset => asset.VoiceId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.Property(asset => asset.MadeWith).HasMaxLength(LessonVersion.MaxToolNameLength);
            entity.Property(asset => asset.Source).HasMaxLength(PictureUpload.MaxSourceLength);
            entity.Property(asset => asset.DrawnWith).HasMaxLength(PictureUpload.MaxDrawnWithLength);
            entity.HasIndex(asset => asset.OwnerId).HasFilter("owner_id IS NOT NULL");
            entity.HasOne<StaffUser>()
                .WithMany()
                .HasForeignKey(asset => asset.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PictureUpload>(entity =>
        {
            entity.ToTable("picture_upload");
            entity.HasKey(upload => upload.Id);
            entity.Property(upload => upload.Id).ValueGeneratedNever();
            entity.Property(upload => upload.Hash).HasMaxLength(64);
            entity.Property(upload => upload.Name).HasMaxLength(MediaAsset.MaxNameLength);
            entity.Property(upload => upload.Use).HasConversion<string>().HasMaxLength(20);
            entity.Property(upload => upload.Source).HasMaxLength(PictureUpload.MaxSourceLength);
            entity.Property(upload => upload.DrawnWith).HasMaxLength(PictureUpload.MaxDrawnWithLength);
            entity.Property(upload => upload.MadeWith).HasMaxLength(LessonVersion.MaxToolNameLength);
            entity.HasIndex(upload => upload.Hash).IsUnique();
            entity.HasIndex(upload => upload.StaffId);
            entity.HasOne<StaffUser>().WithMany().HasForeignKey(upload => upload.StaffId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Voice>(entity =>
        {
            entity.ToTable("voice");
            entity.HasKey(voice => voice.Id);
            entity.Property(voice => voice.Kind).HasConversion<string>();
        });

        modelBuilder.Entity<CurriculumTag>(entity =>
        {
            entity.ToTable("curriculum_tag");
            entity.HasKey(tag => tag.Id);
            entity.HasIndex(tag => new { tag.Framework, tag.Code }).IsUnique();
            entity.Property(tag => tag.DescriptionJson).HasColumnType("jsonb");
        });

        modelBuilder.Entity<LessonCurriculum>(entity =>
        {
            entity.ToTable("lesson_curriculum");
            entity.HasKey(link => new { link.LessonId, link.CurriculumTagId });
            entity.HasOne<Lesson>()
                .WithMany()
                .HasForeignKey(link => link.LessonId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasOne<CurriculumTag>()
                .WithMany()
                .HasForeignKey(link => link.CurriculumTagId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }

    private static void ConfigureProgress(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ProgressEvent>(entity =>
        {
            entity.ToTable("progress_event");
            entity.HasKey(progressEvent => progressEvent.Id);
            entity.Property(progressEvent => progressEvent.Id).ValueGeneratedNever();
            entity.HasIndex(progressEvent => new { progressEvent.ChildId, progressEvent.ReceivedAt });
            entity.Property(progressEvent => progressEvent.PayloadJson).HasColumnType("jsonb");
            entity.Property(progressEvent => progressEvent.Type).HasConversion<string>();
            entity.HasOne<ChildProfile>()
                .WithMany()
                .HasForeignKey(progressEvent => progressEvent.ChildId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne<Lesson>()
                .WithMany()
                .HasForeignKey(progressEvent => progressEvent.LessonId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<LessonProgress>(entity =>
        {
            entity.ToTable("lesson_progress");
            entity.HasKey(progress => new { progress.ChildId, progress.LessonId });
            entity.HasIndex(progress => new { progress.ChildId, progress.UpdatedAt });
            entity.HasOne<ChildProfile>()
                .WithMany()
                .HasForeignKey(progress => progress.ChildId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne<Lesson>()
                .WithMany()
                .HasForeignKey(progress => progress.LessonId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<LessonPractice>(entity =>
        {
            entity.ToTable("lesson_practice");
            entity.HasKey(practice => new { practice.ChildId, practice.LessonId });
            entity.HasOne<ChildProfile>()
                .WithMany()
                .HasForeignKey(practice => practice.ChildId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne<Lesson>()
                .WithMany()
                .HasForeignKey(practice => practice.LessonId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Reward>(entity =>
        {
            entity.ToTable("reward");
            entity.HasKey(reward => reward.Id);
            entity.Property(reward => reward.Slug).HasMaxLength(100);
            entity.HasIndex(reward => reward.Slug).IsUnique();
            entity.Property(reward => reward.NameJson).HasColumnType("jsonb");
        });

        modelBuilder.Entity<ChildReward>(entity =>
        {
            entity.ToTable("child_reward");
            entity.HasKey(earned => new { earned.ChildId, earned.RewardId });
            entity.HasOne<ChildProfile>()
                .WithMany()
                .HasForeignKey(earned => earned.ChildId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasOne<Reward>()
                .WithMany()
                .HasForeignKey(earned => earned.RewardId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<ChildPlayDay>(entity =>
        {
            entity.ToTable("child_play_day");
            entity.HasKey(playDay => new { playDay.ChildId, playDay.Day, playDay.SourceId });
            entity.HasOne<ChildProfile>()
                .WithMany()
                .HasForeignKey(playDay => playDay.ChildId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
