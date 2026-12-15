import { CommonModule } from '@angular/common';
import { Component, HostListener, OnInit } from '@angular/core';

type RoleId = 'guide' | 'booth' | 'prize';

interface ManualStep {
  id: string;
  label: string;
  title: string;
  lead: string;
  points: string[];
  image?: string;
  imageAlt?: string;
  images?: { src: string; alt: string; caption: string }[];
  action?: { label: string; href: string };
  warning?: string;
}

interface ManualRole {
  id: RoleId;
  short: string;
  title: string;
  description: string;
  color: string;
  steps: ManualStep[];
}

@Component({
  selector: 'app-manual-v2',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './manual-v2.component.html',
  styleUrls: ['./manual-v2.component.css', './manual-v2.menu.css', './manual-v2.prize.css', './manual-v2.media.css']
})
export class ManualV2Component implements OnInit {
  selectedRole: RoleId | null = null;
  menuOpen = false;
  readonly cuPointRows = [
    ['650点以上', '10 pt'], ['600〜649点', '6 pt'], ['500〜599点', '5 pt'],
    ['400〜499点', '3 pt'], ['300〜399点', '2 pt'], ['299点以下', '1 pt']
  ];
  readonly cuBonusRows = [['ゾロ目', '+3 pt'], ['LOW TON', '+2 pt'], ['Three in the Black', '+10 pt'], ['その他のアワード', '+3 pt']];
  readonly cuNumberRows = [['10 pt以上', '1'], ['5〜9 pt', '2'], ['3〜4 pt', '3'], ['2 pt', '4'], ['1 pt', '5']];
  readonly bbNumberRows = [['1200点以上 ＋ SB 2本以上', '1'], ['900点以上', '2'], ['700〜899点', '3'], ['400〜699点', '4'], ['399点以下', '5']];
  readonly giftRows = [
    { number: '1', items: [['S', '×1'], ['B', '×1']] },
    { number: '2', items: [['A', '×1'], ['B', '×1']] },
    { number: '3', items: [['B', '×1'], ['C', '×2']] },
    { number: '4', items: [['C', '×2']] },
    { number: '5', items: [['C', '×1']] }
  ];

  readonly roles: ManualRole[] = [
    {
      id: 'guide', short: '誘導', title: '誘導スタッフ', color: '#2368a2',
      description: '受付から空いたブースへの案内まで',
      steps: [
        { id: 'wait', label: '受付', title: '来場順に椅子へ案内する', lead: 'まずは待機列を整えます。', points: ['来場した順番に案内する', 'お子さま連れには「子供用を使いますか？」と確認する', '順番を変更するときは、本人に確認してから調整する'] },
        { id: 'send', label: 'ブースへ案内', title: '空いたブースへ案内する', lead: 'ブーススタッフの合図を待って案内します。', points: ['先頭のお客さんを空いたブースへ案内する', 'ゲームの種類と人数（最大4人）をブーススタッフへ伝える'], warning: '5人以上は複数のグループに分けてください。' },
        { id: 'finish', label: '終了後', title: '景品コーナーへ案内する', lead: 'お客さんが聞いた景品番号を確認します。', points: ['番号を忘れていたらブーススタッフへ確認する', '景品スタッフへ番号を伝える'] }
      ]
    },
    {
      id: 'booth', short: 'ブース', title: 'ブーススタッフ', color: '#2f855a',
      description: 'ゲーム設定、プレイ中、終了後の対応',
      steps: [
        { id: 'prepare', label: '開始前', title: 'ゲームと人数を設定する', lead: '誘導スタッフからゲームと人数を聞きます。', points: ['カウントアップ：COUNT-UPを選ぶ', 'ビッグブル：PARTY → BIG BULL → NEXT', 'プレイ人数を設定する（最大4人）'], images: [
          { src: 'image6.png', alt: 'PRACTICEからCOUNT-UPを選ぶ画面', caption: 'カウントアップ：COUNT-UPを選ぶ' },
          { src: 'image7.png', alt: 'PARTYからBIG BULLを選ぶ画面', caption: 'ビッグブル：PARTY → BIG BULL → NEXT' },
          { src: 'image5.png', alt: '1人から4人までの人数設定画面', caption: 'プレイ人数を設定する（最大4人）' }
        ] },
        { id: 'play', label: 'プレイ中', title: '3投ごとにCHANGEを押す', lead: 'ラウンドの切り替えを確認します。', points: ['基本的に、失投による投げ直しはしない', '必要に応じてボードからダーツを抜く'], image: 'image9.png', imageAlt: 'ROUND CHANGEボタンの場所', warning: '安全のため、人がボード付近にいる間は投げさせないでください。' },
        { id: 'result', label: '終了後', title: '結果を確認して景品番号を伝える', lead: 'スコアフォームの入力が終わるまで結果画面を残します。', points: ['フォーム入力は任意。入力する場合は完了まで画面を変えない', '景品番号を計算し、お客さんへ番号を伝える', '最後にHOMEを押してゲーム選択へ戻る'], image: 'image10.png', imageAlt: 'ゲーム終了後の結果画面', action: { label: '景品番号を計算する', href: '/#prizes' } }
      ]
    },
    {
      id: 'prize', short: '景品', title: '景品スタッフ', color: '#b7791f',
      description: '番号の確認と景品の受け渡し',
      steps: [
        { id: 'number', label: '番号を確認', title: '景品番号を確認する', lead: '計算ツールが使えない場合も、下の表で判定できます。', points: ['景品のやり取りは番号で統一する', '分からない場合はブーススタッフへ確認する'], action: { label: '景品番号の計算画面を開く', href: '/#prizes' } },
        { id: 'give', label: '景品を渡す', title: '番号に対応する景品を渡す', lead: 'AとCは種類の中から1つ選んでもらいます。', points: ['1番：S×1 ＋ B×1', '2番：A×1 ＋ B×1', '3番：B×1 ＋ C×2', '4番：C×2', '5番：C×1'], action: { label: '景品番号の計算画面を開く', href: '/#prizes' } },
        { id: 'stock', label: '在庫切れ', title: '在庫切れは企画メンバーへ確認する', lead: 'その場で独自に景品を変更しません。', points: ['近くのダーツ企画メンバーを呼ぶ', '確認できた代替内容をお客さんへ案内する'], warning: '判断に迷った場合は、自分だけで決めず企画メンバーへ確認してください。' }
      ]
    }
  ];

  get currentRole(): ManualRole | null {
    return this.roles.find(role => role.id === this.selectedRole) ?? null;
  }

  ngOnInit(): void { this.syncFromHash(); }

  @HostListener('window:popstate')
  @HostListener('window:hashchange')
  syncFromHash(): void {
    const match = location.hash.match(/^#role-(guide|booth|prize)(?:-.+)?$/);
    this.selectedRole = match ? match[1] as RoleId : null;
  }

  @HostListener('document:keydown.escape')
  closeMenu(): void { this.menuOpen = false; }

  toggleMenu(): void { this.menuOpen = !this.menuOpen; }

  selectRole(role: ManualRole): void {
    this.selectedRole = role.id;
    this.menuOpen = false;
    history.pushState(null, '', `?manual-v2=1#role-${role.id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  selectStep(role: ManualRole, step: ManualStep): void {
    this.selectedRole = role.id;
    this.menuOpen = false;
    history.pushState(null, '', `?manual-v2=1#role-${role.id}-${step.id}`);
    setTimeout(() => document.getElementById(step.id)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  }

  isCurrentStep(role: ManualRole, step: ManualStep): boolean {
    return location.hash === `#role-${role.id}-${step.id}`;
  }

  prizeLine(line: string): string {
    return line.replace(/([SABC])/g, '<b class="prize-kind" data-kind="$1">$1</b>');
  }

  backToRoles(): void {
    this.selectedRole = null;
    this.menuOpen = false;
    history.pushState(null, '', `${location.pathname}${location.search}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  jumpTo(step: ManualStep): void {
    history.replaceState(null, '', `?manual-v2=1#role-${this.selectedRole}-${step.id}`);
    document.getElementById(step.id)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
}
