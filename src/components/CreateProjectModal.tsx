import React, { useEffect, useState } from 'react';

import { StoryProject, MediaType } from '../types';

import { BUILT_IN_TEMPLATES, MEDIA_TYPE_OPTIONS } from '../data/templates';

import { DEFAULT_THEME_COLOR } from '../design/theme';

import { nextDefaultProjectTitle } from '../utils/projectTitle';
import { ProjectCoverFields } from './ProjectCoverFields';

import {

  ModalOverlay,

  ModalContent,

  ModalHeader,

  ModalFooter,

  Button,

  Input,

  AutoResizeTextarea,

  Select,

  Label,

} from './ui';



export type CreateProjectPayload = Omit<StoryProject, 'id' | 'createdAt' | 'updatedAt'>;



interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: CreateProjectPayload) => void;
  existingProjectTitles?: string[];
}



const INITIAL_FORM = {
  title: '',
  description: '',

  themeColor: DEFAULT_THEME_COLOR,

  coverImage: undefined as string | undefined,

  mediaType: 'movie' as MediaType,

  templateId: BUILT_IN_TEMPLATES[0]?.id ?? 'three-act',

};



export default function CreateProjectModal({
  open,
  onClose,
  onCreate,
  existingProjectTitles = [],
}: CreateProjectModalProps) {

  const [title, setTitle] = useState(INITIAL_FORM.title);

  const [description, setDescription] = useState(INITIAL_FORM.description);

  const [themeColor, setThemeColor] = useState(INITIAL_FORM.themeColor);

  const [coverImage, setCoverImage] = useState<string | undefined>(INITIAL_FORM.coverImage);

  const [mediaType, setMediaType] = useState<MediaType>(INITIAL_FORM.mediaType);

  const [templateId, setTemplateId] = useState(INITIAL_FORM.templateId);



  const existingTitlesKey = existingProjectTitles.join('\0');

  useEffect(() => {
    if (!open) return;
    setTitle(nextDefaultProjectTitle(existingProjectTitles));
    setDescription(INITIAL_FORM.description);
    setThemeColor(INITIAL_FORM.themeColor);
    setCoverImage(INITIAL_FORM.coverImage);
    setMediaType(INITIAL_FORM.mediaType);
    setTemplateId(INITIAL_FORM.templateId);
  }, [open, existingTitlesKey]);



  if (!open) return null;



  const handleSubmit = () => {
    const fallbackTitle = nextDefaultProjectTitle(existingProjectTitles);
    onCreate({
      title: title.trim() || fallbackTitle,

      description: description.trim(),

      mediaType,

      templateId,

      themeColor,

      coverImage,

    });

    onClose();

  };



  return (

    <ModalOverlay onClose={onClose}>

      <ModalContent className="max-w-lg w-full max-h-[90dvh] flex flex-col" aria-label="創建新劇本">

        <ModalHeader>

          <h2 className="text-base font-semibold text-foreground">創建新劇本</h2>

        </ModalHeader>



        <div className="flex-1 overflow-y-auto space-y-4 p-6 text-left">

          <div className="space-y-1">

            <Label htmlFor="new-title">標題</Label>

            <Input id="new-title" value={title} onChange={(e) => setTitle(e.target.value)} />

          </div>

          <div className="space-y-1">

            <Label htmlFor="new-desc">說明</Label>

            <AutoResizeTextarea

              id="new-desc"

              value={description}

              onChange={(e) => setDescription(e.target.value)}

            />

          </div>



          <ProjectCoverFields

            themeColor={themeColor}

            coverImage={coverImage}

            onThemeColorChange={setThemeColor}

            onCoverImageChange={setCoverImage}

          />



          <div className="space-y-1">

            <Label htmlFor="new-media">媒體類型</Label>

            <Select

              id="new-media"

              value={mediaType}

              onChange={(e) => setMediaType(e.target.value as MediaType)}

              className="w-full"

            >

              {MEDIA_TYPE_OPTIONS.map(({ value, label }) => (

                <option key={value} value={value}>

                  {label}

                </option>

              ))}

            </Select>

          </div>

          <div className="space-y-1">

            <Label htmlFor="new-template">結構模板</Label>

            <Select

              id="new-template"

              value={templateId}

              onChange={(e) => setTemplateId(e.target.value)}

              className="w-full"

            >

              {BUILT_IN_TEMPLATES.map((t) => (

                <option key={t.id} value={t.id}>

                  {t.name}

                </option>

              ))}

            </Select>

          </div>

        </div>



        <ModalFooter>

          <Button variant="ghost" size="sm" type="button" onClick={onClose}>

            取消

          </Button>

          <Button size="sm" type="button" onClick={handleSubmit}>

            創建

          </Button>

        </ModalFooter>

      </ModalContent>

    </ModalOverlay>

  );

}

