window.QVConfig = {
    MASTER_API_URL: 'https://script.google.com/macros/s/AKfycbxC-GMDDE0ONl94SuEM4vPgaiFl8wccxj1wUTXQDt4GcJm0KWSAclYODS9E0JUAOh_WkQ/exec',
    SAVED_KEY: 'qv_saved_quotes_v1',
    PREFS_KEY: 'qv_prefs_v1',
    CUSTOM_TEMPLATES_KEY: 'qv_studio_templates_v1',
    CUSTOM_WORKSPACES_KEY: 'qv_custom_workspaces_v1',

    defaultWorkspaces: [
        {
            id: 'ws_1',
            active: 'true',
            title: 'Workspace 1',
            url: 'https://script.google.com/macros/s/AKfycbxk6lpb3kDEq3xp9HdLekqwkF0uJ5cimOmd0iYjZP0g8KakzYrT38E_-LnHKPC-r_OW/exec',
            is_default: 'false'
        },
        {
            id: 'ws_2',
            active: 'true',
            title: 'Workspace 2 (Gujarati)',
            url: 'https://script.google.com/macros/s/AKfycbz1n2betusQxtHRpyQVc7OlMK8YAGsNHa60HFu9mZ0Mpg4W8gUdv-R3CJwPPtxH8uhR/exec',
            is_default: 'false'
        },
        {
            id: 'ws_3',
            active: 'true',
            title: 'Main',
            url: 'https://script.google.com/macros/s/AKfycbxC-GMDDE0ONl94SuEM4vPgaiFl8wccxj1wUTXQDt4GcJm0KWSAclYODS9E0JUAOh_WkQ/exec',
            is_default: 'true'
        }
    ],

    fonts: [
        'Anek Gujarati', 'Baloo Bhai 2', 'Fredoka', 'Nunito', 'Hind Vadodara',
        'Mukta Vaani', 'Rasa', 'Farsan', 'Mogra', 'Shrikhand',
        'Poppins', 'Bebas Neue', 'Montserrat', 'Kumar One', 'Laila', 'Kalam'
    ],

    solidColors: [
        '#ff595e', '#ff924c', '#ffca3a', '#8ac926',
        '#1982c4', '#8b5cf6', '#ec4899', '#1e1b4b', '#ffffff'
    ],

    textColors: [
        '#ffffff', '#1e1b4b', '#fde047', '#ff595e',
        '#38bdf8', '#34d399', '#f472b6', '#000000'
    ],

    frameColors: [
        '#ffffff', '#fde047', '#ff595e', '#38bdf8',
        '#a855f7', '#34d399', '#1e1b4b'
    ],

    gradientColors: [
        { c1: '#ff595e', c2: '#ffca3a' },
        { c1: '#00c6ff', c2: '#0072ff' },
        { c1: '#f953c6', c2: '#b91d73' },
        { c1: '#11998e', c2: '#38ef7d' },
        { c1: '#8E2DE2', c2: '#4A00E0' },
        { c1: '#ff9a9e', c2: '#fad0c4' },
        { c1: '#1e1b4b', c2: '#312e81' },
        { c1: '#f59e0b', c2: '#ef4444' }
    ],

    studioTemplates: [
        {
            name: 'Rainbow',
            bgType: 'grad', c1: '#ff595e', c2: '#38bdf8', angle: 135,
            bg: 'linear-gradient(135deg, #ff595e, #ffca3a, #38bdf8)',
            color: '#ffffff', qm: true, pattern: 'dots', patternOpacity: 0.16, frame: 'none'
        },
        {
            name: 'Cotton Candy',
            bgType: 'grad', c1: '#f472b6', c2: '#a855f7', angle: 135,
            bg: 'linear-gradient(135deg, #f472b6, #a855f7)',
            color: '#ffffff', qm: false, pattern: 'none', patternOpacity: 0.2, frame: 'rounded'
        },
        {
            name: 'Sunny Day',
            bgType: 'grad', c1: '#fde047', c2: '#fb923c', angle: 135,
            bg: 'linear-gradient(135deg, #fde047, #fb923c)',
            color: '#451a03', qm: true, pattern: 'stripes', patternOpacity: 0.12, frame: 'dashed'
        },
        {
            name: 'Minty Pop',
            bgType: 'grad', c1: '#34d399', c2: '#0ea5e9', angle: 135,
            bg: 'linear-gradient(135deg, #34d399, #0ea5e9)',
            color: '#ffffff', qm: false, pattern: 'grid', patternOpacity: 0.14, frame: 'none'
        },
        {
            name: 'Space Berry',
            bgType: 'grad', c1: '#312e81', c2: '#7c3aed', angle: 135,
            bg: 'linear-gradient(135deg, #312e81, #7c3aed)',
            color: '#fde047', qm: true, pattern: 'stars', patternOpacity: 0.24, frame: 'gold'
        },
        {
            name: 'Toy Box',
            bgType: 'solid', solid: '#fffbeb',
            bg: '#fffbeb',
            color: '#1e1b4b', qm: true, pattern: 'dots', patternOpacity: 0.12, frame: 'double'
        },
        {
            name: 'Berry Fizz',
            bgType: 'grad', c1: '#ec4899', c2: '#f43f5e', angle: 150,
            bg: 'linear-gradient(150deg, #ec4899, #f43f5e)',
            color: '#ffffff', qm: true, pattern: 'diagonal', patternOpacity: 0.15, frame: 'polaroid'
        },
        {
            name: 'Midnight Gold',
            bgType: 'solid', solid: '#0f172a',
            bg: '#0f172a',
            color: '#fef08a', qm: true, pattern: 'none', patternOpacity: 0.2, frame: 'gold'
        }
    ],

    stickers: [
        '✨', '🌟', '🌈', '❤️', '🦋', '🚀',
        '🎨', '🌸', '👑', '💡', '🔥', '😊',
        '🌻', '🎈', '🎵', '🍀', '💎', '🐾'
    ],

    patterns: [
        { id: 'none', label: 'None' },
        { id: 'dots', label: 'Polka Dots' },
        { id: 'grid', label: 'Grid Paper' },
        { id: 'stripes', label: 'Stripes' },
        { id: 'diagonal', label: 'Diagonal' },
        { id: 'stars', label: 'Sparkles' },
        { id: 'checker', label: 'Checker' }
    ],

    frames: [
        { id: 'none', label: 'None' },
        { id: 'classic', label: 'Classic' },
        { id: 'double', label: 'Double' },
        { id: 'dashed', label: 'Doodle' },
        { id: 'rounded', label: 'Soft Pill' },
        { id: 'gold', label: 'Gold Glow' },
        { id: 'polaroid', label: 'Polaroid' }
    ],

    wallpapers: [
        {
            id: 'brand-aurora',
            name: 'Brand Aurora',
            color: '#ffffff',
            bg: 'radial-gradient(circle at 82% 18%, rgba(231, 104, 0, 0.72) 0%, transparent 50%), radial-gradient(circle at 18% 82%, rgba(255, 203, 18, 0.48) 0%, transparent 48%), linear-gradient(145deg, #031536 0%, #062A66 58%, #0e4194 100%)'
        },
        {
            id: 'sunset-dunes',
            name: 'Sunset Dunes',
            color: '#ffffff',
            bg: 'radial-gradient(circle at 75% 24%, rgba(255, 214, 102, 0.85) 0%, transparent 32%), radial-gradient(circle at 20% 85%, rgba(124, 45, 18, 0.7) 0%, transparent 55%), linear-gradient(165deg, #f97316 0%, #ea580c 48%, #7c2d12 100%)'
        },
        {
            id: 'pastel-clouds',
            name: 'Pastel Sky',
            color: '#1e1b4b',
            bg: 'radial-gradient(circle at 22% 28%, rgba(255, 255, 255, 0.88) 0%, transparent 38%), radial-gradient(circle at 78% 72%, rgba(251, 207, 232, 0.85) 0%, transparent 45%), linear-gradient(135deg, #bae6fd 0%, #e9d5ff 52%, #fbcfe8 100%)'
        },
        {
            id: 'starry-cosmos',
            name: 'Cosmos',
            color: '#fef08a',
            bg: 'radial-gradient(circle at 25% 25%, rgba(139, 92, 246, 0.55) 0%, transparent 42%), radial-gradient(circle at 80% 75%, rgba(14, 165, 233, 0.45) 0%, transparent 44%), radial-gradient(rgba(255, 255, 255, 0.85) 1px, transparent 1.5px), linear-gradient(160deg, #020617 0%, #0f172a 55%, #1e1b4b 100%)'
        },
        {
            id: 'warm-parchment',
            name: 'Warm Paper',
            color: '#292524',
            bg: 'radial-gradient(circle at 85% 15%, rgba(251, 191, 36, 0.25) 0%, transparent 45%), radial-gradient(circle at 15% 85%, rgba(231, 104, 0, 0.14) 0%, transparent 45%), linear-gradient(135deg, #fffbeb 0%, #fef3c7 55%, #fde68a 100%)'
        },
        {
            id: 'ocean-bokeh',
            name: 'Ocean Glow',
            color: '#ffffff',
            bg: 'radial-gradient(circle at 20% 25%, rgba(56, 189, 248, 0.6) 0%, transparent 40%), radial-gradient(circle at 75% 30%, rgba(45, 212, 191, 0.5) 0%, transparent 42%), radial-gradient(circle at 55% 80%, rgba(14, 165, 233, 0.5) 0%, transparent 45%), linear-gradient(150deg, #042f2e 0%, #0f172a 100%)'
        },
        {
            id: 'rose-velvet',
            name: 'Rose Glow',
            color: '#ffffff',
            bg: 'radial-gradient(circle at 78% 22%, rgba(251, 113, 133, 0.72) 0%, transparent 46%), radial-gradient(circle at 18% 78%, rgba(244, 114, 182, 0.52) 0%, transparent 48%), linear-gradient(145deg, #4c0519 0%, #831843 55%, #be185d 100%)'
        },
        {
            id: 'emerald-mint',
            name: 'Forest Mist',
            color: '#ffffff',
            bg: 'radial-gradient(circle at 78% 20%, rgba(52, 211, 153, 0.52) 0%, transparent 46%), radial-gradient(circle at 20% 80%, rgba(16, 185, 129, 0.45) 0%, transparent 46%), linear-gradient(155deg, #022c22 0%, #064e3b 55%, #047857 100%)'
        }
    ],

    textBackdrops: [
        { id: 'none', label: 'None', bg: 'transparent' },
        { id: 'dark', label: 'Dark Glass', bg: 'rgba(6, 20, 48, 0.58)' },
        { id: 'light', label: 'Light Pill', bg: 'rgba(255, 255, 255, 0.86)' },
        { id: 'cream', label: 'Warm Card', bg: 'rgba(255, 248, 235, 0.90)' },
        { id: 'orange', label: 'Flame Tint', bg: 'rgba(231, 104, 0, 0.78)' }
    ],

    textOutlines: [
        { id: 'none', label: 'None', width: 0, color: '#000000' },
        { id: 'dark-thin', label: 'Dark Thin', width: 1.2, color: 'rgba(4, 21, 54, 0.95)' },
        { id: 'dark-bold', label: 'Dark Bold', width: 2.2, color: 'rgba(4, 21, 54, 0.98)' },
        { id: 'light-thin', label: 'White Thin', width: 1.5, color: 'rgba(255, 255, 255, 0.95)' }
    ]
};
