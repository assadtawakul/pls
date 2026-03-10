import logo from "@/assets/logo.png";

interface LogoProps {
  variant?: "light" | "dark" | "auto";
  className?: string;
  width?: number;
  height?: number;
}

export function Logo({ variant = "auto", className = "", width = 140, height = 40 }: LogoProps) {
  return (
    <img 
      src={logo} 
      alt="PLS Suite" 
      className={className}
      width={width}
      height={height}
      style={{ objectFit: 'contain' }}
    />
  );
}

export function LogoIcon({ className = "", size = 32 }: { className?: string; size?: number }) {
  return (
    <div 
      className={`flex items-center justify-center rounded-lg bg-primary ${className}`}
      style={{ width: size, height: size }}
    >
      <span className="text-primary-foreground font-bold text-sm">PL</span>
    </div>
  );
}
