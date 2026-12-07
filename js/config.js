window.QVConfig = {
    SAVED_KEY: 'qv_saved_quotes_v1',
    PREFS_KEY: 'qv_prefs_v1',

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
    ]
};
