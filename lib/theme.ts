// 밝은 화면과 어두운 화면. 고른 적이 없으면 폰 설정을 따르고, 고르면 이 브라우저에 남긴다.
// 지금 모드는 <html data-theme>에 있고, 색은 globals.css가 이 값을 보고 정한다.

const KEY = "theme";

// 화면이 그려지기 전에 실행한다(layout.tsx). 그 뒤에 하면 밝은 화면이 잠깐 번쩍인다.
export const THEME_SCRIPT = `(function(){var m=matchMedia("(prefers-color-scheme: dark)");function set(){var t=null;try{t=localStorage.getItem("${KEY}")}catch(e){}document.documentElement.dataset.theme=t==="dark"||t==="light"?t:m.matches?"dark":"light"}set();m.addEventListener("change",set)})()`;

export const isDark = () => document.documentElement.dataset.theme === "dark";

export function chooseTheme(dark: boolean) {
  const theme = dark ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // 저장할 수 없는 브라우저면 이번에 연 동안만 바뀐다.
  }
}

// 모드가 바뀔 때마다 알려 준다.
export function onThemeChange(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  return () => observer.disconnect();
}
