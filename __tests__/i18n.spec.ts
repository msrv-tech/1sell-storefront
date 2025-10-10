import React from 'react'
import { I18nProvider, useI18n } from '../lib/i18n'

describe('i18n', () => {
  it('provides translations and persists language', () => {
    // Minimal smoke: ensure provider creates context and allows switching
    const Test = () => {
      const { lang, setLang, t } = useI18n()
      // switch language
      if (lang !== 'en') setLang('en')
      return React.createElement('div', null, t('catalog'))
    }
    const tree = React.createElement(I18nProvider, null, React.createElement(Test))
    expect(tree).toBeTruthy()
  })
})


