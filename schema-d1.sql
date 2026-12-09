-- Cloudflare D1 (SQLite) Schema for llinktr.com

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
    title TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '/static/assets/images/avatar-selin.jpg',
    cover_url TEXT NOT NULL DEFAULT '',
    theme_id TEXT NOT NULL DEFAULT 'cyber_lime',
    accent_color TEXT NOT NULL DEFAULT '',
    text_color TEXT NOT NULL DEFAULT '',
    button_style TEXT NOT NULL DEFAULT '' CHECK (button_style IN ('', 'solid', 'glass', 'outline', 'neon', 'brutal')),
    button_radius TEXT NOT NULL DEFAULT 'rounded' CHECK (button_radius IN ('rounded', 'pill', 'sharp')),
    custom_bg_url TEXT NOT NULL DEFAULT '',
    layout_mode TEXT NOT NULL DEFAULT 'bento' CHECK (layout_mode IN ('list', 'bento')),
    social_icons_json TEXT NOT NULL DEFAULT '[]',
    social_position TEXT NOT NULL DEFAULT 'top' CHECK (social_position IN ('top', 'bottom')),
    social_style TEXT NOT NULL DEFAULT 'glass' CHECK (social_style IN ('glass', 'solid', 'outline', 'brand')),
    social_size TEXT NOT NULL DEFAULT 'md' CHECK (social_size IN ('sm', 'md', 'lg')),
    social_clicks_count INTEGER NOT NULL DEFAULT 0,
    header_style TEXT NOT NULL DEFAULT 'classic' CHECK (header_style IN ('classic', 'banner', 'fade_banner', 'minimal', 'card')),
    font_pair TEXT NOT NULL DEFAULT 'modern',
    bg_effect TEXT NOT NULL DEFAULT 'static' CHECK (bg_effect IN ('static', 'float', 'glow', 'reveal', 'rain', 'touch_ripple', 'touch_sparks', 'aurora_mesh', 'starfield', 'matrix_rain', 'floating_orbs', 'cyber_net', 'confetti_flow', 'snow_crystal')),
    card_bg_override TEXT NOT NULL DEFAULT '',
    bg_color_override TEXT NOT NULL DEFAULT '',
    footer_style TEXT NOT NULL DEFAULT 'standard' CHECK (footer_style IN ('standard', 'minimal')),
    custom_css TEXT NOT NULL DEFAULT '',
    is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
    is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0, 1)),
    views_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    page_id INTEGER NOT NULL REFERENCES pages(id) ON DELETE CASCADE,
    block_type TEXT NOT NULL CHECK (
        block_type IN ('social', 'button', 'commerce', 'header', 'divider', 'text', 'video', 'map', 'contact', 'image_card', 'gallery', 'social_row', 'logo')
    ),
    title TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '',
    config_json TEXT NOT NULL DEFAULT '{}',
    size TEXT NOT NULL DEFAULT 'full' CHECK (size IN ('full', 'half')),
    position INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    clicks_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_themes (
    id TEXT PRIMARY KEY,
    owner_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    scope TEXT NOT NULL DEFAULT 'user' CHECK (scope IN ('global', 'user')),
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'custom' CHECK (category IN ('solid', 'pattern', 'photo', 'custom')),
    description TEXT NOT NULL DEFAULT '',
    bg_css TEXT NOT NULL,
    bg_size TEXT NOT NULL DEFAULT 'auto',
    card_bg TEXT NOT NULL,
    card_border TEXT NOT NULL,
    text_color TEXT NOT NULL,
    muted_color TEXT NOT NULL,
    accent_color TEXT NOT NULL,
    button_bg TEXT NOT NULL,
    button_text TEXT NOT NULL,
    button_border TEXT NOT NULL,
    button_style TEXT NOT NULL DEFAULT 'solid' CHECK (button_style IN ('solid', 'glass', 'outline', 'neon', 'brutal')),
    is_dark INTEGER NOT NULL DEFAULT 1 CHECK (is_dark IN (0, 1)),
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS short_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    code TEXT NOT NULL UNIQUE COLLATE NOCASE,
    original_url TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    clicks_count INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS click_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    page_id INTEGER REFERENCES pages(id) ON DELETE CASCADE,
    block_id INTEGER REFERENCES blocks(id) ON DELETE CASCADE,
    short_link_id INTEGER REFERENCES short_links(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (event_type IN ('view', 'click', 'short_click')),
    city TEXT NOT NULL DEFAULT 'İstanbul',
    lat REAL NOT NULL DEFAULT 41.0082,
    lng REAL NOT NULL DEFAULT 28.9784,
    ip_hash TEXT NOT NULL DEFAULT '',
    user_agent TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS blog_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Rehber',
    summary TEXT NOT NULL,
    content_json TEXT NOT NULL DEFAULT '[]',
    cover_url TEXT NOT NULL DEFAULT '/static/assets/images/card-blog-1.jpg',
    read_minutes INTEGER NOT NULL DEFAULT 4,
    is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS help_articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE COLLATE NOCASE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Başlangıç',
    summary TEXT NOT NULL,
    steps_json TEXT NOT NULL DEFAULT '[]',
    tags_json TEXT NOT NULL DEFAULT '[]',
    image_url TEXT NOT NULL DEFAULT '',
    is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL DEFAULT '',
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied')),
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL,
    details_json TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_uploads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    url TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pages_user_id ON pages(user_id);
CREATE INDEX IF NOT EXISTS idx_pages_slug ON pages(slug);
CREATE INDEX IF NOT EXISTS idx_blocks_page_pos ON blocks(page_id, position);
CREATE INDEX IF NOT EXISTS idx_short_code ON short_links(code);
CREATE INDEX IF NOT EXISTS idx_events_created ON click_events(created_at);
CREATE INDEX IF NOT EXISTS idx_events_page_created ON click_events(page_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_uploads_user ON user_uploads(user_id, id DESC);
