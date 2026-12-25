"use client";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu } from "lucide-react";
import { Sidebar } from "./Sidebar";

interface HeaderProps {
  className?: string;
}

export const Header: React.FC<HeaderProps> = ({ className = "" }) => {
  const [isScrolled, setIsScrolled] = useState<boolean>(false);
  const [showSidebar, setShowSidebar] = useState<boolean>(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const lastScrollY = useRef(0);
  const headerRef = useRef<HTMLElement>(null);
  const currentTranslateY = useRef(0);

  const handleThemeToggle = () =>
    setTheme((prev) => (prev === "light" ? "dark" : "light"));

  // Scroll handler for 1-to-1 synced reveal-on-scroll
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const diff = currentScrollY - lastScrollY.current;

      // Header is ~80px tall plus margins, so -150px safely hides it
      currentTranslateY.current = Math.min(
        Math.max(currentTranslateY.current - diff, -150),
        0
      );

      if (headerRef.current) {
        headerRef.current.style.transform = `translate(-50%, ${currentTranslateY.current}px)`;
      }

      lastScrollY.current = currentScrollY;
      setIsScrolled(currentScrollY > 0);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Navigation links
  const navLinks: { href: string; label: string }[] = [
    { href: "/", label: "Home" },
    { href: "/about", label: "About" },
    { href: "/blog", label: "Blog" },
    { href: "/gallery", label: "Gallery" },
    { href: "/contact", label: "Contact" }
  ];

  return (
    <>
      <header
        ref={headerRef}
        className={`fixed z-50 left-1/2 w-[95%] md:w-full max-w-7xl md:px-12 py-3 top-2 md:top-4 transition-colors duration-300 ${isScrolled
          ? "bg-white/90 backdrop-blur-md shadow-md rounded-full"
          : "bg-transparent shadow-sm rounded-full"
          } ${className}`}
        style={{ transform: "translate(-50%, 0px)" }}
      >
        <div className="flex items-center px-4 md:px-0 w-full gap-10">
          {/* Logo */}
          <div className="flex items-center z-10">
            <Link href={"/"}>
              <Image
                src="/smartist-logo-1.jpg"
                alt="Artworks by Smartist logo"
                width={40}
                height={40}
                className="w-[40px] h-[40px] rounded-full object-cover"
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-6 ml-auto">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium hover:text-black text-gray-700 relative group overflow-hidden"
              >
                {link.label}
                <span className="inline-flex w-full h-[1px] bg-black absolute bottom-0 left-0 transform -translate-x-[50%] scale-0 group-hover:translate-x-0 duration-300 group-hover:scale-100"></span>
              </Link>
            ))}
          </nav>

          {/* Mobile Menu Button */}
          <div className="flex gap-4 md:hidden items-center ml-auto">
            <button
              className="flex items-center gap-2 p-1 rounded-lg hover:bg-gray-100 transition duration-300"
              onClick={() => setShowSidebar(true)}
              aria-label="Open Sidebar"
            >
              <Menu className="h-6 w-6 text-gray-600" />
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <Sidebar
        isOpen={showSidebar}
        onClose={() => setShowSidebar(false)}
        theme={theme}
        onThemeToggle={handleThemeToggle}
      />
    </>
  );
};
