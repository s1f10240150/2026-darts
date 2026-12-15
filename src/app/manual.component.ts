import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
interface GuidePage { links?: { label: string; category: number; page?: number; tab?: string }[]; title: string; navLabel?: string; lines: string[]; image?: string; alt?: string; hint?: string; images?: { src: string; alt: string; caption: string }[]; emphasis?: string[]; }
interface SearchResult { category: number; page: number; group: string; title: string; excerpt: string; match: '一致' | '関連' | '近い結果'; score: number; }
@Component({selector: 'app-manual', standalone: true, imports: [CommonModule, FormsModule], templateUrl: './manual.component.html', styleUrls: ['./manual.component.css', './manual.prize.css', './manual.mobile.css', './manual.search.css', './manual.navigation.css', './manual.readability.css', './manual.ipad.css', './manual.theme.css', './manual.sections.css', './manual.home.css']})
export class ManualComponent implements OnInit {
  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;
  menuOpen = false;
  searchOpen = false;
  searchQuery = '';

  ngOnInit(): void { this.openHash(); }
  @HostListener('document:keydown.escape')
  closeOverlays(): void { this.menuOpen = false; this.searchOpen = false; }
  @HostListener('window:popstate')
  @HostListener('window:hashchange')
  openHash(): void {
    const match = decodeURI(location.hash).match(/^#guide-(\d+)-(\d+)(?:-(判定|配布))?$/u);
    if (!match) {
      this.category = -1;
      this.page = 0;
      this.prizeTab = '判定';
      this.menuOpen = false;
      window.scrollTo({ top: 0 });
      return;
    }
    const category = Number(match[1]), page = Number(match[2]);
    if (!this.groups[category]?.pages[page]) return;
    this.category = category; this.page = page;
    this.prizeTab = match[3] === '配布' ? '配布' : '判定';
    if (category !== 5) setTimeout(() => this.scrollToTopic(category, page), 0);
  }
  follow(event: Event, link: { category: number; page?: number; tab?: string }): void {
    event.preventDefault();
    this.category = link.category; this.page = link.page ?? 0;
    this.prizeTab = link.tab === '配布' ? '配布' : '判定';
    history.pushState(null, '', this.linkHash(link));
    if (link.category !== 5) setTimeout(() => this.scrollToTopic(link.category, link.page ?? 0), 0);
  }
  linkHash(link: { category: number; page?: number; tab?: string }): string {
    return `/manual#guide-${link.category}-${link.page ?? 0}${link.tab ? '-' + link.tab : ''}`;
  }
  category = -1;
  page = 0;
  prizeTab: '判定' | '配布' = '判定';
  prizeGame: 'CU' | 'BB' = 'CU';
  get visibleTopics(): GuidePage[] {
    return this.groups[this.category].pages;
  }
  readonly cuRows = [
    ['650点以上', '+10 pt'], ['600点〜649点', '+6 pt'], ['500点〜599点', '+5 pt'],
    ['400点〜499点', '+3 pt'], ['300点〜399点', '+2 pt'], ['299点以下', '+1 pt'],
    ['スコアがゾロ目', '+3 pt'], ['LOW TONを獲得', '+2 pt'],
    ['Three in the Blackを獲得', '+10 pt'], ['上記以外のアワードを獲得', '+3 pt']
  ];
  readonly cuPrizeRows = [['10 pt以上', '1'], ['5〜9 pt', '2'], ['3〜4 pt', '3'], ['2 pt', '4'], ['1 pt', '5']];
  readonly bbRows = [['1200点以上かつSBが2本以上 ※', '1'], ['900点以上', '2'], ['700〜899点', '3'], ['400〜699点', '4'], ['399点以下', '5']];
  readonly giftRows = [
    { number: '1', items: [['S', 'x1'], ['B', 'x1']] },
    { number: '2', items: [['A', 'x1'], ['B', 'x1']] },
    { number: '3', items: [['B', 'x1'], ['C', 'x2']] },
    { number: '4', items: [['C', 'x2']] },
    { number: '5', items: [['C', 'x1']] }
  ];
  prizeLabels(text: string): string {
    return text.replace(/[SABC]/g, kind => `<b class="prize-kind-label prize-kind-${kind}">${kind}</b>`);
  }
  giftAlternative(number: string): string {
    switch (number) {
      case '1': return 'Sがない場合：A×1 ＋ B×1\nBがない場合：S×1 ＋ C×1\nSとBがない場合：A×1 ＋ C×1\nS・A・Bがない場合：C×5';
      case '2': return 'Aがない場合：B×1 ＋ C×3\nBがない場合：A×1 ＋ C×1\nAとBがない場合：C×4';
      case '3': return 'Bがない場合：C×3';
      default: return '';
    }
  }
  readonly kindRows = [
    ['S', '安楽亭 お食事券'], ['A', 'マスカラ\nボールペン'], ['B', 'ステッカー'],
    ['C', 'ペコちゃんキャンディ\nマシュマロ\nクッピーラムネ']
  ];
  readonly replacementRows = [
    { from: 'S', quantity: '1 つ', to: [['A', '1 つ'], ['C', '4 つ']] },
    { from: 'A', quantity: '1 つ', to: [['C', '3 つ']] },
    { from: 'B', quantity: '1 つ', to: [['C', '1 つ']] }
  ];
  readonly groups: { name: string; pages: GuidePage[] }[] = [
    { name: 'ゲームのルール', pages: [
      { title: '基本ルール', lines: ['1ラウンド3投', '一人8ラウンド実施、計24投', '複数人の場合、1ラウンドごとに交代'] },
      { title: '注意事項', lines: ['当たり前ですが、ダーツを人に向かって投げると大怪我につながります！', '投げる際は必ず周囲を確認する！', '説明時に強く喚起するなど、細心の注意を払ってください！', 'また、野球投げは危険なので禁止とします！'] },
      { title: '今回は2種類のゲームを用意しています！', lines: ['・カウントアップ', '・ビッグブル', 'グループでどちらかを選択してもらいます。', '・1グループ上限4人', '5人以上の場合、複数グループに分けてください。'] },
      { title: 'カウントアップ', lines: ['・ヒットしたスコアは全て加算', '24投の合計スコアが最終スコアとなります'] },
      { title: 'ビッグブル', lines: ['・ルールはカウントアップと同じ', '・カウントアップより点数を稼ぎやすい！'] }
    ]},
    { name: '誘導・景品スタッフ', pages: [
      { title: '誘導スタッフ（1~2名程度）', navLabel: '誘導スタッフ', lines: ['主な仕事内容は以下の通りです', '① 来場したお客さんの着席案内', 'お客さんが来場したら、来場順に椅子へ案内してください。', 'お子さま連れの方には「子供用を使いますか？」と確認してください。', '順番の調整が必要な場合は「ご案内の順番が前後しますが、よろしいですか？」と確認し、了承を得たうえで座る位置を調整してください。', '② 空いたブースへの誘導', 'ブーススタッフの合図で先頭のお客さんの誘導をお願いします。', 'その際、ブーススタッフにゲーム内容と人数（1~4人）を伝えてください。'] },
      { title: '景品スタッフ（1~2名程度）', navLabel: '景品スタッフ', links: [{ label: '景品の渡し方を見る →', category: 5, tab: '配布' }], lines: ['主な仕事内容は以下の通りです', '① ゲーム終了後の景品お渡し', 'ゲームを終えて景品コーナーに来たお客さんに、案内された景品を渡してください。', '渡す景品の内容は「景品の渡し方」で確認できます。'] }
    ]},
    { name: 'ブーススタッフ', pages: [
      { title: 'ブーススタッフ（各ブース1名）', navLabel: '① ブース案内', links: [{ label: 'ゲームの選び方を見る →', category: 4, page: 0 }, { label: '人数の設定を見る →', category: 4, page: 2 }], lines: ['主な仕事内容は以下の通りです', '①ブース案内', 'ブースが空いたら誘導スタッフに合図を送り、お客さんを案内してください。', 'その際、誘導スタッフから聞いたゲーム内容と人数をiPadに入力してください。', '・〈任意〉子供向けブースの設置', '小さいお子さんがいた場合、子供用のブースを現在のボードスタンドの前に設置してください。', '（終了後の片付けもお願いします！）'] },
      { title: 'ブーススタッフ（各ブース1名）', navLabel: '② ゲーム管理・終了後', links: [{ label: 'ゲーム中の操作を見る →', category: 4, page: 3 }, { label: 'ゲーム終了後の操作を見る →', category: 4, page: 4 }, { label: '景品の判定を見る →', category: 5 }, { label: '景品の渡し方を見る →', category: 5, tab: '配布' }], lines: ['②ゲーム管理', 'ゲーム中のアプリの管理や、必要に応じてダーツをボードから抜くといった作業をお願いします。', '③ゲーム終了後の案内', 'ゲームが終わったら、お客さんにスコアフォームを入力してもらうように催促してください！（強制ではない）', 'その後、お客さんに景品の番号を伝え、お客さんを案内してください。', 'なお、景品には種類があるため、景品の指示は正確にお願いします！', '景品番号と渡す内容を確認してください。'] }
    ]},
    { name: 'ボードの起動・接続', pages: [
      { title: '起動・ボードとの接続', navLabel: '起動・接続', lines: ['アプリを起動したら、ボード本体下部の電源スイッチを長押しして起動・接続してください。', '（スイッチはボタンではなく感知式なので、反応が悪い場合があります）', '接続に成功すると、電源スイッチのLEDが赤点滅から緑点灯に変わります。'], emphasis: ['長押し', '赤点滅から緑点灯'], images: [
        { src: 'image3.jpeg', alt: '起動時のボード下部のスイッチ', caption: '起動時' },
        { src: 'image4.jpeg', alt: '接続完了時のボード下部のスイッチ', caption: '接続完了時' }
      ] }
    ]},
    { name: 'ゲームの操作', pages: [
      { title: 'カウントアップを選ぶ', navLabel: 'カウントアップを選ぶ', lines: ['画面に「COUNT-UP」が表示されていれば、そのままタップしてください。', '見当たらない場合は、画面下の「PRACTICE」から「COUNT-UP」を選んでください。'], hint: 'COUNT-UPを選択（見当たらなければPRACTICEから）', image: 'image6.png', alt: 'PRACTICEとCOUNT-UPを選ぶゲーム選択画面' },
      { title: 'ビッグブルを選ぶ', navLabel: 'ビッグブルを選ぶ', lines: ['① 画面下の「PARTY」をタップします。', '②「BIG BULL」を選び、右の「NEXT」をタップします。'], hint: 'PARTY → BIG BULL → NEXT', image: 'image7.png', alt: 'PARTYとBIG BULLを選ぶゲーム選択画面' },
      { title: '人数を設定する（最大4人）', navLabel: '人数を設定', lines: ['プレイする人数を設定してください（最大4人まで）。'], emphasis: ['最大4人まで'], image: 'image5.png', alt: '1人から4人までの人数設定画面' },
      { title: 'ゲーム中の操作', navLabel: 'ゲーム中の操作', lines: ['基本的に、失投など得点が入らなかった場合の投げなおしはNGとします。', '（3回投げたら次のラウンドへ）', '次のラウンドへ移行する際は、アプリ右下またはボード下部にある「CHANGE」ボタンをタップしてください。'], emphasis: ['NG', 'CHANGE'], image: 'image9.png', alt: '右下のROUND CHANGEボタン' },
      { title: 'ゲーム終了後', navLabel: 'ゲーム終了後', lines: ['お客さんがスコアフォームに入力する場合、以下の画面にデータが残っているので入力の終了まで画面を変えないでください！', 'その後、右上の「HOME」ボタンを押すと、ゲーム選択の画面に戻ります。'], emphasis: ['入力の終了まで画面を変えない', 'HOME'], image: 'image10.png', alt: 'スコア・アワードのデータ' }
    ]},
    { name: '景品番号と渡し方', pages: [
      { title: '景品について', lines: ['景品に関するやり取りは、混乱を避けるために番号で行ってください！', 'ブーススタッフ向け説明', '計算ツールで景品番号を確認し、表示された赤の番号をお客さんに伝えてください！ ツールが使えない場合は、以下の表で確認してください。'] },
      { title: '誘導スタッフ向け説明', lines: ['お客さんから聞いた番号に対応する景品をお客さんに渡してください！', 'AおよびCの種類の景品はどれか1つをお客さんに選んでもらう形とします。', 'そのため、景品は早い者勝ちとします。', 'もし当日分のAまたはCの在庫が無くなってしまった場合、配る景品を以下のように変更してください。'] },
      { title: 'BB / SB本数の確認', lines: ['※ 黄枠内の数字が2以上が条件'], image: 'image11.png', alt: 'ビッグブル結果画面。黄色い中心の下にSB本数7を表示' }
    ]},
    { name: '困ったとき', pages: [
      { title: '分からないことがあったら', lines: ['全ての時間帯にダーツ企画のメンバーがいます。', '分からないことやトラブル、判断に迷うことがあった場合は、自分だけで判断せず、近くのダーツ企画メンバーに確認してください。'] }
    ]}
  ];
  get current(): GuidePage | null { return this.groups[this.category]?.pages[this.page] ?? null; }
  get count(): number { return this.groups[this.category]?.pages.length ?? 0; }
  get searchResults(): SearchResult[] {
    const terms = this.searchQuery.trim().split(/[\s　]+/u).map(term => this.normalizeSearchText(term)).filter(Boolean);
    if (!terms.length) return [];
    const results: SearchResult[] = [];
    this.groups.forEach((group, category) => group.pages.forEach((topic, page) => {
      // 一般ルールはスライド・PDFで確認するため、現場対応用検索からは除外
      if (category === 0) return;
      const fields = [group.name, topic.title, topic.navLabel, topic.hint, ...topic.lines].filter((value): value is string => Boolean(value));
      const normalizedFields = fields.map(field => this.normalizeSearchText(field));
      const matches = terms.map(term => this.bestSearchMatch(term, normalizedFields));
      if (matches.some(match => match.score === 0)) return;
      const weakestMatch = matches.reduce((weakest, match) => match.score < weakest.score ? match : weakest);
      const excerptIndex = matches.reduce((best, match) => match.score > best.score ? match : best).field;
      results.push({
        category, page, group: group.name, title: this.friendlyTitle(topic),
        excerpt: fields[excerptIndex] || topic.lines[0] || '',
        match: weakestMatch.kind, score: matches.reduce((sum, match) => sum + match.score, 0)
      });
    }));
    return results.sort((a, b) => b.score - a.score || a.category - b.category || a.page - b.page).slice(0, 8);
  }
  get searchResultGroups(): { name: string; results: SearchResult[] }[] {
    const groups: { name: string; results: SearchResult[] }[] = [];
    this.searchResults.forEach(result => {
      let group = groups.find(item => item.name === result.group);
      if (!group) { group = { name: result.group, results: [] }; groups.push(group); }
      group.results.push(result);
    });
    return groups;
  }
  private normalizeSearchText(value: string): string {
    return value.normalize('NFKC').toLocaleLowerCase('ja')
      .replace(/[ァ-ヶ]/g, char => String.fromCharCode(char.charCodeAt(0) - 0x60))
      .replace(/[^\p{L}\p{N}]+/gu, '');
  }
  private bestSearchMatch(term: string, fields: string[]): { score: number; kind: SearchResult['match']; field: number } {
    let best = { score: 0, kind: '近い結果' as SearchResult['match'], field: 0 };
    const related = this.relatedSearchTerms(term);
    fields.forEach((field, index) => {
      if (field.includes(term)) best = this.preferMatch(best, { score: 100 + Math.min(term.length, 20), kind: '一致', field: index });
      for (const synonym of related) {
        if (field.includes(synonym)) best = this.preferMatch(best, { score: 70 + Math.min(synonym.length, 20), kind: '関連', field: index });
      }
      if (term.length >= 3 && this.hasCloseSubstring(term, field)) {
        best = this.preferMatch(best, { score: 45, kind: '近い結果', field: index });
      }
    });
    return best;
  }
  private preferMatch(current: { score: number; kind: SearchResult['match']; field: number }, candidate: { score: number; kind: SearchResult['match']; field: number }) {
    return candidate.score > current.score ? candidate : current;
  }
  private relatedSearchTerms(term: string): string[] {
    const groups = [
      ['景品', 'けいひん', 'ぷれぜんと', 'しょうひん'],
      ['人数', 'にんずう', 'ぷれいやー', 'ぷれーやー'],
      ['子供', 'こども', 'きっず'],
      ['投げ直し', '投げなおし', 'やりなおし', 'みす', '失投'],
      ['終了', 'おわり', '終わり', 'ほーむ', 'home'],
      ['次', 'つぎ', 'ちぇんじ', 'change', '交代'],
      ['かうんとあっぷ', 'countup', 'cu'],
      ['びっぐぶる', 'びっくぶる', 'bigbull', 'bb'],
      ['点数', 'すこあ', 'score', '得点'],
      ['受付', 'うけつけ', '誘導', '案内'],
      ['在庫', 'ざいこ', '品切れ', '売り切れ', '代替']
    ];
    const group = groups.find(items => items.includes(term));
    return group ? group.filter(item => item !== term) : [];
  }
  private hasCloseSubstring(term: string, text: string): boolean {
    const allowance = term.length >= 7 ? 2 : 1;
    for (let length = Math.max(2, term.length - allowance); length <= term.length + allowance; length++) {
      for (let start = 0; start + length <= text.length; start++) {
        if (this.editDistance(term, text.slice(start, start + length), allowance) <= allowance) return true;
      }
    }
    return false;
  }
  private editDistance(left: string, right: string, limit: number): number {
    if (Math.abs(left.length - right.length) > limit) return limit + 1;
    let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
    for (let i = 1; i <= left.length; i++) {
      const current = [i];
      let rowMinimum = i;
      for (let j = 1; j <= right.length; j++) {
        current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
        rowMinimum = Math.min(rowMinimum, current[j]);
      }
      if (rowMinimum > limit) return limit + 1;
      previous = current;
    }
    return previous[right.length];
  }
  select(index: number, page = 0): void {
    this.category = index; this.page = page; this.prizeTab = '判定'; this.menuOpen = false;
    history.pushState(null, '', this.linkHash({ category: index, page }));
    if (index === 5) window.scrollTo({ top: 0, behavior: 'smooth' });
    else setTimeout(() => this.scrollToTopic(index, page), 0);
  }
  jumpToPage(page: number): void {
    this.page = page;
    history.pushState(null, '', this.linkHash({ category: this.category, page }));
    this.scrollToTopic(this.category, page);
  }
  scrollToTopic(category: number, page: number): void {
    document.getElementById(`guide-${category}-${page}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  toggleMenu(): void { this.menuOpen = !this.menuOpen; this.searchOpen = false; }
  toggleSearch(): void {
    this.searchOpen = !this.searchOpen; this.menuOpen = false;
    if (this.searchOpen) setTimeout(() => this.searchInput?.nativeElement.focus(), 0);
  }
  openSearchResult(result: SearchResult): void {
    this.select(result.category, result.page);
    this.searchOpen = false; this.searchQuery = '';
  }
  friendlyTitle(topic: GuidePage): string {
    const titles: Record<string, string> = {
      '基本ルール': 'ゲームは何投する？',
      '注意事項': '安全のための注意',
      '今回は2種類のゲームを用意しています！': 'ゲームを選ぶ',
      'カウントアップ': 'カウントアップのルール',
      'ビッグブル': 'ビッグブルのルール',
      '誘導スタッフ': '誘導スタッフがすること',
      '景品スタッフ': '景品スタッフがすること',
      '① ブース案内': 'お客さんを案内する',
      '② ゲーム管理・終了後': 'プレイ中・終了後にすること',
      '起動・接続': 'ボードを起動・接続する',
      'ゲーム中の操作': 'プレイ中にすること',
      'ゲーム終了後': 'ゲームが終わったら',
      '景品について': '景品番号を確認する',
      '誘導スタッフ向け説明': '番号どおりに景品を渡す',
      '分からないことがあったら': '分からないことがあったら'
    };
    const source = topic.navLabel || topic.title;
    return titles[source] || source;
  }
  move(delta: number): void { this.page = Math.max(0, Math.min(this.count - 1, this.page + delta)); }
  gameTone(topic: GuidePage): string | null {
    if (topic.title.includes('カウントアップ')) return 'cu';
    if (topic.title.includes('ビッグブル') || topic.title.startsWith('BB /')) return 'bb';
    return null;
  }
  lineStyle(line: string): string {
    const text = line.replace(/^・\s*/, '');
    if (/^[①②③]|^〈任意〉/.test(text)) return 'step';
    if (/大怪我|必ず周囲|野球投げ|投げなおしはNG|画面を変えない|細心の注意/.test(text)) return 'warning';
    if (/^（|^主な仕事内容|^なお、|^また、|^そのため、/.test(text)) return 'note';
    if (/してください|お願いします|伝えてください|選んでください|タップ/.test(text)) return 'action';
    return 'body';
  }
  inlineLine(line: string, phrases: string[] = []): string {
    let html = this.emphasize(line, phrases);
    html = html.replace(/^([①②③④])\s*/, '<b class="manual-step-number">$1</b> ');
    html = html.replace(/ゲーム内容/g, `ゲーム内容（<a class="inline-guide-link manual-game-name cu" href="/manual#guide-4-0">カウントアップ</a>／<a class="inline-guide-link manual-game-name bb" href="/manual#guide-4-1">ビッグブル</a>）`);
    const references: [string, number, number, string?][] = [
      ['人数をiPadに入力', 4, 2],
      ['iPadの操作', 4, 3], ['景品の渡し方', 5, 0, '配布'],
      ['景品番号', 5, 0], ['渡す内容', 5, 0, '配布']
    ];
    for (const [text, category, page, tab] of references) {
      html = html.replace(text, `<a class="inline-guide-link" href="${this.linkHash({ category, page, tab })}">${text}</a>`);
    }
    html = html.replace(/1ラウンド3投|一人8ラウンド|計24投|1ラウンドごとに交代|1グループ上限4人|1~4人|5人以上|最大4人|ゲーム内容|景品番号|人数分|番号で|番号に対応する景品|投げなおし|強制ではない|早い者勝ち|ゲーム内容と人数/g,
      text => `<b class="manual-key">${text}</b>`);
    html = html.replace(/カウントアップ|ビッグブル|COUNT-UP|BIG BULL/g, name =>
      `<strong class="manual-game-name ${name === 'カウントアップ' || name === 'COUNT-UP' ? 'cu' : 'bb'}">${name}</strong>`);
    return html;
  }
  emphasize(line: string, phrases: string[] = []): string {
    line = line.replace(/^・\s*/, '');
    const escaped = [...phrases].sort((a, b) => b.length - a.length).map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!escaped.length) return line;
    return line.replace(new RegExp(`(${escaped.join('|')})`, 'g'), '<strong class="manual-emphasis">$1</strong>');
  }
}
