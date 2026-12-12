import { useState } from "react";
import { ChevronDown, FileText, Heart, Inbox, LogOut, Megaphone, BarChart3, Moon, PlusCircle, Search, Settings, ShieldCheck, Sun, Tags, UserRound } from "lucide-react";
import { useTheme } from "../lib/theme";
import { Logo } from "./Logo";
import { SearchBar } from "./SearchBar";

function NavItem({ target, current, setView, children }) {
  const active = current === target;
  return (
    <button
      onClick={() => setView({ name: target })}
      className={`relative shrink-0 whitespace-nowrap text-sm px-1 py-1 transition-colors ${
        active ? "text-neutral-900 font-medium" : "text-neutral-500 hover:text-neutral-900"
      }`}
    >
      {children}
      <span
        className={`absolute left-0 right-0 -bottom-[1px] h-[2px] rounded-full brand-gradient transition-transform duration-200 origin-left ${
          active ? "scale-x-100" : "scale-x-0"
        }`}
      />
    </button>
  );
}

// 계정 메뉴 — 아바타가 뭘 누르는 자리인지 애매했던 걸 "이름 + 화살표 = 열리는 메뉴"로 명확하게 바꿈.
// 메뉴 항목은 onMouseDown을 씀 — onBlur(패널 닫기)보다 먼저 실행돼야 클릭이 씹히지 않음 (SearchBar와 동일 패턴).
function UserMenu({ user, setView, onLogout }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        className={`flex items-center gap-2 pl-1 pr-2 py-1 rounded-full transition-colors ${
          open ? "bg-neutral-100" : "hover:bg-neutral-100"
        }`}
      >
        <span className="w-7 h-7 rounded-full brand-gradient text-on-accent text-xs font-medium flex items-center justify-center shrink-0">
          {user.nickname.slice(0, 1)}
        </span>
        <span className="text-sm text-neutral-700 max-w-[6rem] truncate hidden sm:inline">{user.nickname}</span>
        <ChevronDown size={14} className={`text-neutral-400 transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl ring-1 ring-neutral-200 shadow-xl overflow-hidden z-40 py-1.5">
          <div className="px-4 py-2 border-b border-neutral-100">
            <div className="text-sm font-medium text-neutral-900 truncate">{user.nickname}님</div>
            <div className="text-xs text-neutral-400 truncate">{user.email}</div>
          </div>
          <button
            onMouseDown={() => setView({ name: "mypage" })}
            className="w-full text-left px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 flex items-center gap-2.5 transition-colors"
          >
            <UserRound size={15} className="text-neutral-400" /> 마이페이지
          </button>
          <button
            onMouseDown={() => setView({ name: "editProfile" })}
            className="w-full text-left px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 flex items-center gap-2.5 transition-colors"
          >
            <Settings size={15} className="text-neutral-400" /> 내 정보 수정
          </button>
          <button
            onMouseDown={() => setView({ name: "mySubmissions" })}
            className="w-full text-left px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 flex items-center gap-2.5 transition-colors"
          >
            <FileText size={15} className="text-neutral-400" /> 내 제보
          </button>
          {(user.role === "editor" || user.role === "admin") && (
            <button
              onMouseDown={() => setView({ name: "submissionQueue" })}
              className="w-full text-left px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 flex items-center gap-2.5 transition-colors"
            >
              <Inbox size={15} className="text-neutral-400" /> 제보 승인
            </button>
          )}
          {(user.role === "editor" || user.role === "admin") && (
            // 제보 없이 바로 등록하는 진입점. 과거 밈을 에디터가 직접 많이 넣어야 해서(아카이브) 제보 큐를 거치지 않는 길을 열어둠.
            <button
              onMouseDown={() => setView({ name: "registerMeme" })}
              className="w-full text-left px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 flex items-center gap-2.5 transition-colors"
            >
              <PlusCircle size={15} className="text-neutral-400" /> 밈 등록
            </button>
          )}
          {user.role === "admin" && (
            <button
              onMouseDown={() => setView({ name: "admin" })}
              className="w-full text-left px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 flex items-center gap-2.5 transition-colors"
            >
              <ShieldCheck size={15} className="text-neutral-400" /> 사용자 관리
            </button>
          )}
          {user.role === "admin" && (
            <button
              onMouseDown={() => setView({ name: "adminStats" })}
              className="w-full text-left px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 flex items-center gap-2.5 transition-colors"
            >
              <BarChart3 size={15} className="text-neutral-400" /> 사이트 통계
            </button>
          )}
          {user.role === "admin" && (
            <button
              onMouseDown={() => setView({ name: "adminCategories" })}
              className="w-full text-left px-4 py-2.5 text-sm text-neutral-700 hover:bg-neutral-50 flex items-center gap-2.5 transition-colors"
            >
              <Tags size={15} className="text-neutral-400" /> 카테고리 관리
            </button>
          )}
          <div className="h-px bg-neutral-100 my-1" />
          <button
            onMouseDown={onLogout}
            className="w-full text-left px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors"
          >
            <LogOut size={15} /> 로그아웃
          </button>
        </div>
      )}
    </div>
  );
}

export function NavBar({ view, setView, user, onLogout, memes }) {
  const [navSearch, setNavSearch] = useState(false);
  const { theme, toggle } = useTheme();

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-neutral-200/80">
      {/* 휴대폰에선 두 줄: 로고+아이콘 / 메뉴(가로 스크롤). md 이상은 한 줄. */}
      <div className="max-w-5xl mx-auto px-5 py-3 flex flex-wrap md:flex-nowrap items-center gap-x-6 gap-y-2">
        <Logo onClick={() => setView({ name: "home" })} />
        <nav className="order-last md:order-none w-full md:w-auto flex items-center gap-5 md:flex-1 overflow-x-auto -mb-1 pb-1 md:mb-0 md:pb-0">
          <NavItem target="home" current={view.name} setView={setView}>홈</NavItem>
          <NavItem target="trend" current={view.name} setView={setView}>트렌드</NavItem>
          <NavItem target="dictionary" current={view.name} setView={setView}>밈 사전</NavItem>
          <NavItem target="archive" current={view.name} setView={setView}>역사</NavItem>
          <button
            onClick={() => setNavSearch((v) => !v)}
            className={`shrink-0 whitespace-nowrap text-sm px-1 py-1 flex items-center gap-1 transition-colors ${
              navSearch ? "text-neutral-900" : "text-neutral-500 hover:text-neutral-900"
            }`}
          >
            <Search size={14} /> 검색
          </button>
        </nav>
        <div className="ml-auto flex items-center gap-4">
          <button
            onClick={toggle}
            aria-label={theme === "dark" ? "밝은 화면으로" : "어두운 화면으로"}
            title={theme === "dark" ? "밝은 화면으로" : "어두운 화면으로"}
            className="text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            onClick={() => setView({ name: "submit" })}
            aria-label="제보하기"
            className={`text-sm flex items-center gap-1 transition-colors ${
              view.name === "submit" ? "text-violet-600" : "text-neutral-500 hover:text-violet-600"
            }`}
          >
            <Megaphone size={14} /> <span className="hidden sm:inline">제보하기</span>
          </button>
          <button
            onClick={() => setView({ name: "scraps" })}
            aria-label="스크랩"
            className={`text-sm flex items-center gap-1 transition-colors ${
              view.name === "scraps" ? "text-rose-500" : "text-neutral-500 hover:text-rose-500"
            }`}
          >
            <Heart size={14} fill={view.name === "scraps" ? "currentColor" : "none"} />
            <span className="hidden sm:inline">스크랩</span>
          </button>
          {user ? (
            <UserMenu user={user} setView={setView} onLogout={onLogout} />
          ) : (
            <button onClick={() => setView({ name: "auth" })} className="btn-primary !px-3.5 !py-1.5 text-sm whitespace-nowrap">
              로그인
            </button>
          )}
        </div>
      </div>
      {navSearch && (
        <div className="max-w-5xl mx-auto px-5 pb-3">
          <SearchBar
            size="small"
            memes={memes}
            onSearch={(q) => {
              setNavSearch(false);
              setView({ name: "search", query: q });
            }}
          />
        </div>
      )}
    </header>
  );
}
