import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { Taste } from "@/app/taste";
import { WatchAll } from "@/app/watch-button";
import { CATALOG_TAG, getItems } from "@/lib/catalog";
import { localePath } from "@/lib/i18n/config";
import { getLang } from "@/lib/i18n/server";
import { installedPackage } from "@/lib/watch";
import type { Guide } from "./parts";

const TEXT = {
  en: {
    check: ["Already have servers connected?", "See known security problems, and the version to change to. No account needed.", "Check my config"],
    skills: ["Want Claude to do more?", "We picked skills for design, writing, social media and learning.", "See skill picks"],
    next: "Read next",
  },
  ko: {
    check: ["이미 연결해 둔 서버가 있나요?", "알려진 보안 문제와 바꿀 버전을 보여 드려요. 가입하지 않아도 돼요.", "내 설정 검사하기"],
    skills: ["클로드에게 더 맡겨 보세요", "디자인, 글쓰기, SNS, 공부에 쓰는 스킬을 골랐어요.", "스킬 추천 보기"],
    next: "이어서 볼 글",
  },
  ja: {
    check: ["すでに接続しているサーバーはありますか？", "既知のセキュリティ問題と、変更先のバージョンがわかります。登録は不要です。", "自分の設定をチェックする"],
    skills: ["Claudeにもっと任せてみませんか？", "デザイン、文章、SNS、学習に使えるスキルを選びました。", "おすすめスキルを見る"],
    next: "次に読む（英語）",
  },
  zh: {
    check: ["已经连接了服务器？", "查看已知的安全问题和该换的版本。无需注册。", "检查我的配置"],
    skills: ["让 Claude 做更多事", "我们挑选了设计、写作、社交媒体和学习用的技能。", "查看技能推荐"],
    next: "接着看（英文）",
  },
} as const;

// The servers of a guide that DuoM can send emails about: listed, with an npm or PyPI package.
async function watchable(names: string[]) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  // A build without DATABASE_URL would open the embedded database and stop in the middle of a write, which broke it on 2027-01-01.
  if (process.env.NEXT_PHASE === "phase-production-build" && !process.env.DATABASE_URL) return [];
  const found = await getItems(names);
  return names.flatMap((n) => {
    const it = found.get(n);
    return it?.listed && it.status === "active" && installedPackage(it.serverJson) ? [{ name: n, title: it.title ?? n }] : [];
  });
}

// What to do after reading: a first look at the server the guide connects and a few known ones, or skills where nothing gets connected.
export async function GuideEnd({ guide, list }: { guide: Guide; list: Guide[] }) {
  const [lang, servers] = await Promise.all([getLang(), guide.servers ? watchable(guide.servers) : []]);
  const t = TEXT[lang];
  const [title, text, button] = guide.make ? t.skills : t.check;
  const same = list.filter((g) => !g.make === !guide.make);
  const at = same.indexOf(guide);
  const other = list.filter((g) => !g.make !== !guide.make);
  const next = [...same.slice(at + 1), ...same.slice(0, at), ...other].slice(0, 3);
  const plain = servers.length ? (
    <WatchAll servers={servers} leftOut={[]} on={null} />
  ) : (
    <section className="border-t border-line py-7">
      <h2 className="text-balance text-[17px] font-semibold tracking-[-0.015em]">{title}</h2>
      <p className="mt-1 text-balance text-[14px] leading-relaxed text-muted">{text}</p>
      <Link href={localePath(guide.make ? "/skills" : "/check", lang)} className="press btn btn-lg btn-main mt-4 max-sm:w-full">
        {button}
      </Link>
    </section>
  );
  return (
    <div className="max-w-3xl lg:col-start-2">
      {guide.make ? (
        plain
      ) : (
        <Suspense fallback={<div className="min-h-[300px]" />}>
          <Taste first={guide.servers}>{plain}</Taste>
        </Suspense>
      )}
      <nav aria-label={t.next} className="border-t border-line py-7">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em]">{t.next}</h2>
        <ul className="mt-2 divide-y divide-line">
          {next.map((g) => (
            <li key={g.slug}>
              <Link href={localePath(`/guides/${g.slug}`, lang)} className="block py-3 text-pretty text-[15px] underline-offset-4 hover:underline">
                {g.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
