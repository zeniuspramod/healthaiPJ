"use client"

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import { Button, Separator } from "@healthai/ui"
import {
    Bold,
    Italic,
    List,
    ListOrdered,
    Link as LinkIcon,
    Image as ImageIcon,
    Undo,
    Redo,
    Code
} from "lucide-react"
import { useEffect } from 'react'

interface EmailEditorProps {
    content: string
    onChange: (content: string) => void
    editable?: boolean
}

export function EmailEditor({ content, onChange, editable = true }: EmailEditorProps) {
    const editor = useEditor({
        extensions: [
            StarterKit,
            Link.configure({
                openOnClick: false,
                HTMLAttributes: {
                    class: 'text-blue-500 hover:underline',
                },
            }),
            Image,
            Placeholder.configure({
                placeholder: 'Write your email content here...',
            })
        ],
        content: content,
        editable: editable,
        onUpdate: ({ editor }) => {
            onChange(editor.getHTML())
        },
        editorProps: {
            attributes: {
                class: 'prose prose-sm max-w-none focus:outline-none min-h-[300px] p-4',
            },
        },
        immediatelyRender: false,
    })

    // Sync content if it changes externally (e.g. from template selection)
    useEffect(() => {
        if (editor && content !== editor.getHTML()) {
            editor.commands.setContent(content)
        }
    }, [content, editor])

    if (!editor) {
        return null
    }

    return (
        <div className="border rounded-md bg-white">
            {/* Toolbar */}
            <div className="flex items-center gap-1 p-2 border-b bg-gray-50 flex-wrap">
                <Button
                    variant="ghost"
                    size="sm"
                    className={editor.isActive('bold') ? 'bg-muted' : ''}
                    onClick={() => editor.chain().focus().toggleBold().run()}
                >
                    <Bold className="h-4 w-4" />
                </Button>

                <Button
                    variant="ghost"
                    size="sm"
                    className={editor.isActive('italic') ? 'bg-muted' : ''}
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                >
                    <Italic className="h-4 w-4" />
                </Button>

                <Separator orientation="vertical" className="h-6 mx-1" />

                <Button
                    variant="ghost"
                    size="sm"
                    className={editor.isActive('bulletList') ? 'bg-muted' : ''}
                    onClick={() => editor.chain().focus().toggleBulletList().run()}
                >
                    <List className="h-4 w-4" />
                </Button>

                <Button
                    variant="ghost"
                    size="sm"
                    className={editor.isActive('orderedList') ? 'bg-muted' : ''}
                    onClick={() => editor.chain().focus().toggleOrderedList().run()}
                >
                    <ListOrdered className="h-4 w-4" />
                </Button>

                <Separator orientation="vertical" className="h-6 mx-1" />

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                        const previousUrl = editor.getAttributes('link').href
                        const url = window.prompt('URL', previousUrl)

                        if (url === null) {
                            return
                        }

                        if (url === '') {
                            editor.chain().focus().extendMarkRange('link').unsetLink().run()
                            return
                        }

                        editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
                    }}
                    className={editor.isActive('link') ? 'bg-muted' : ''}
                >
                    <LinkIcon className="h-4 w-4" />
                </Button>

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                        const url = window.prompt('Image URL')
                        if (url) {
                            editor.chain().focus().setImage({ src: url }).run()
                        }
                    }}
                >
                    <ImageIcon className="h-4 w-4" />
                </Button>

                <div className="flex-1" />

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => editor.chain().focus().undo().run()}
                    disabled={!editor.can().undo()}
                >
                    <Undo className="h-4 w-4" />
                </Button>

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => editor.chain().focus().redo().run()}
                    disabled={!editor.can().redo()}
                >
                    <Redo className="h-4 w-4" />
                </Button>
            </div>

            {/* Editor Area */}
            <div className="min-h-[300px]">
                <EditorContent editor={editor} />
            </div>

            {/* Status Bar / Variables */}
            <div className="border-t p-2 text-xs text-muted-foreground flex justify-between bg-gray-50">
                <span>
                    {editor.storage.characterCount?.characters()} characters
                </span>
                <div>
                    Supported: <code className="bg-gray-200 px-1 rounded">{`{{ lead_name }}`}</code>, <code className="bg-gray-200 px-1 rounded">{`{{ company_name }}`}</code>, <code className="bg-gray-200 px-1 rounded">{`{{ tenant_name }}`}</code>, <code className="bg-gray-200 px-1 rounded">{`{{ platform_link }}`}</code>
                </div>
            </div>
        </div>
    )
}
