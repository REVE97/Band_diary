export type ResultMessage = {
  type: string
  title: string
  message: string
}
export type ResultModalState = ResultMessage & { isOpen: boolean }
export type InputChange = React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
