/** Birth year per language, for Code Age. Unknown languages count as 2005. */
export const ERAS: Record<string, number> = {
  Assembly: 1949, Fortran: 1957, COBOL: 1959, Lisp: 1958, C: 1972, Makefile: 1976, Smalltalk: 1972,
  "C++": 1985, "Objective-C": 1984, Perl: 1987, Erlang: 1986, Shell: 1989, "Vim Script": 1991, Haskell: 1990,
  Python: 1991, Lua: 1993, R: 1993, Ruby: 1995, Java: 1995, JavaScript: 1995, PHP: 1995, OCaml: 1996,
  HTML: 1993, CSS: 1996, "C#": 2000, "Visual Basic .NET": 2001, Groovy: 2003, Scala: 2004, PowerShell: 2006,
  "F#": 2005, Clojure: 2007, Go: 2009, CoffeeScript: 2009, Rust: 2015, Kotlin: 2011, Elixir: 2012,
  Dart: 2011, TypeScript: 2012, Julia: 2012, Swift: 2014, Vue: 2014, Svelte: 2016, Zig: 2016,
  Nix: 2003, Dockerfile: 2013, HCL: 2014, Solidity: 2015, Crystal: 2014, Nim: 2008, "Jupyter Notebook": 2014,
  Astro: 2021, Gleam: 2016, Mojo: 2023, MDX: 2018, Odin: 2016, Starlark: 2015, Roc: 2021, Jsonnet: 2014,
};

export const LANG_FALLBACK_COLORS: Record<string, string> = {
  TypeScript: "#3178C6", JavaScript: "#F1E05A", Python: "#3572A5", Rust: "#DEA584", Go: "#00ADD8",
  Java: "#B07219", "C++": "#F34B7D", C: "#555555", "C#": "#178600", Ruby: "#701516", PHP: "#4F5D95",
  Swift: "#F05138", Kotlin: "#A97BFF", Shell: "#89E051", HTML: "#E34C26", CSS: "#663399", Dart: "#00B4AB",
  Zig: "#EC915C", Elixir: "#6E4A7E", Haskell: "#5E5086", Lua: "#000080", Vue: "#41B883", Svelte: "#FF3E00",
};
