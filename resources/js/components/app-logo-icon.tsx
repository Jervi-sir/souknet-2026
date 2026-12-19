import type { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg
            {...props}
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            {/* Upper fold — Forest Green (Light) / Sage (Dark) */}
            <path
                className="fill-[#365C48] dark:fill-[#A4C5A7]"
                d="M10 5H29L24.5 11.5H13.5C12.1193 11.5 11 12.6193 11 14V15.5H20L15.5 21H10C6.68629 21 4 18.3137 4 15V11C4 7.68629 6.68629 5 10 5Z"
            />
            {/* Center connector — Warm Amber */}
            <path
                className="fill-[#D97706] dark:fill-[#FBBF24]"
                d="M16 15H24L20 21H12L16 15Z"
            />
            {/* Lower fold — Muted Sage */}
            <path
                className="fill-[#5B8A6E] dark:fill-[#729C78]"
                d="M26 31H7L11.5 24.5H22.5C23.8807 24.5 25 23.3807 25 22V20.5H16L20.5 15H26C29.3137 15 32 17.6863 32 21V25C32 28.3137 29.3137 31 26 31Z"
            />
        </svg>
    );
}
