import { ManualComponent } from './manual.component';

describe('マニュアル検索', () => {
  let component: ManualComponent;

  beforeEach(() => { component = new ManualComponent(); });

  it('英字の空白や大小文字を無視して検索する', () => {
    component.searchQuery = 'count up';
    expect(component.searchResults.some(result => result.title.includes('カウントアップ'))).toBeTrue();
  });

  it('ひらがなや関連語から検索する', () => {
    component.searchQuery = 'けいひん';
    expect(component.searchResults.some(result => result.group.includes('景品'))).toBeTrue();
  });

  it('1文字程度のタイプミスでも近い結果を返す', () => {
    component.searchQuery = 'ビックブル';
    expect(component.searchResults.some(result => result.title.includes('ビッグブル'))).toBeTrue();
  });
});
